// Main-thread facade over the PSD worker (workers/psd.worker.ts), the shape of
// lib/codecWorkerClient.ts: the worker is built and probed once, on the first
// PSD, and any failure to start sends every call to the main-thread codec for
// the rest of the session. A worker is an accelerator here, never the only way.
//
// Reading never loses its input: the worker gets the File, which the main
// thread keeps, so a worker that dies mid-read is followed by a main-thread
// read of the same file. Writing TRANSFERS the document's planes (copying a
// 200 MB document's planes would double the peak), so a worker that dies
// mid-write cannot be retried here: the export fails with a message, and the
// person exports again (the next attempt runs on the main thread).
import * as Comlink from "comlink";
import { documentBuffers, type LayeredDocument } from "@/lib/layered/document";
import { FileError, fileMessage } from "@/lib/fileMessage";
import type { PsdAPI, PsdResult } from "@/workers/psd.worker";
import { PsdError } from "./format";

let api: Comlink.Remote<PsdAPI> | null = null;
let readiness: Promise<boolean> | null = null;
let live: Worker | null = null;
/** Rejects when the running worker dies (an error event after the probe, an
 *  unreadable message). Every call races it: Comlink never rejects a call
 *  whose worker stopped answering, so without it a read or write that was in
 *  flight when the worker crashed would wait for good. */
let died: Promise<never> | null = null;

function ensureReady(): Promise<boolean> {
  if (readiness) return readiness;
  readiness = new Promise<boolean>((resolve) => {
    let worker: Worker | null = null;
    let settled = false;
    let kill: (e: Error) => void = () => {};
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      if (!ok) {
        console.warn("PSD worker unavailable, using the main thread");
        try {
          worker?.terminate();
        } catch {
          /* noop */
        }
        api = null;
      }
      resolve(ok);
    };
    // Before the probe answers, a failure means "no worker"; after it, the
    // worker that was working has died: reject what is in flight, stop it,
    // and send every later call to the main thread.
    const fail = () => {
      if (!settled) return finish(false);
      kill(new Error("The PSD worker stopped"));
      giveUp();
    };
    try {
      if (typeof Worker === "undefined") return finish(false);
      worker = new Worker(new URL("../../workers/psd.worker.ts", import.meta.url), { type: "module" });
      live = worker;
      died = new Promise<never>((_, reject) => {
        kill = reject;
      });
      died.catch(() => {}); // nobody may be waiting when it dies
      worker.onerror = fail;
      worker.onmessageerror = fail;
      api = Comlink.wrap<PsdAPI>(worker);
      const timeout = setTimeout(() => finish(false), 3000);
      api
        .ping()
        .then(() => finish(true))
        .catch(() => finish(false))
        .finally(() => clearTimeout(timeout));
    } catch {
      finish(false);
    }
  });
  return readiness;
}

/** After a call the worker did not answer, or a worker that died: stop it,
 *  and every later call runs on the main thread. */
function giveUp(): void {
  console.warn("PSD worker failed, using the main thread");
  try {
    live?.terminate();
  } catch {
    /* noop */
  }
  live = null;
  readiness = Promise.resolve(false);
  api = null;
}

/** A worker call, or the worker's death, whichever comes first. */
function call<T>(p: PromiseLike<T>): Promise<T> {
  return died ? Promise.race([p, died]) : Promise.resolve(p);
}

function unwrap<T>(r: PsdResult<T>): T {
  if (!r.ok) throw new PsdError(r.refused);
  return r.value;
}

/** Read a PSD or PSB into a LayeredDocument, off the main thread when it can. */
export async function readPsdFile(file: File): Promise<LayeredDocument> {
  if ((await ensureReady()) && api) {
    let r: PsdResult<LayeredDocument> | null = null;
    try {
      r = await call<PsdResult<LayeredDocument>>(api.read(file));
    } catch (e) {
      console.error("PSD worker read failed:", e);
      giveUp();
    }
    if (r) return unwrap(r);
  }
  const { readPsdDocument } = await import("./codec");
  return readPsdDocument(new Uint8Array(await file.arrayBuffer()));
}

/** The error a failed worker write shows, carrying what went wrong. Built
 *  here because the app's ES2020 lib has no `cause` option on `Error`. */
function writeFailed(cause: unknown): Error {
  const err = new FileError(fileMessage("files.psd.notWritten"));
  Object.defineProperty(err, "cause", { value: cause });
  return err;
}

/** Write a LayeredDocument as a PSD. The document's planes are TRANSFERRED to
 *  the worker when there is one: the caller must not use them afterwards. */
export async function writePsdFile(doc: LayeredDocument): Promise<Uint8Array> {
  if ((await ensureReady()) && api) {
    try {
      return unwrap(await call<PsdResult<Uint8Array>>(api.write(Comlink.transfer(doc, documentBuffers(doc)))));
    } catch (e) {
      if (e instanceof PsdError) throw e;
      console.error("PSD worker write failed:", e);
      giveUp();
      throw writeFailed(e);
    }
  }
  const { writePsdDocument } = await import("./codec");
  return writePsdDocument(doc);
}
