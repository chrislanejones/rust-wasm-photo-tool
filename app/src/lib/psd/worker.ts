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
import type { PsdAPI, PsdResult } from "@/workers/psd.worker";
import { PsdError } from "./format";

let api: Comlink.Remote<PsdAPI> | null = null;
let readiness: Promise<boolean> | null = null;

function ensureReady(): Promise<boolean> {
  if (readiness) return readiness;
  readiness = new Promise<boolean>((resolve) => {
    let worker: Worker | null = null;
    let settled = false;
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
    try {
      if (typeof Worker === "undefined") return finish(false);
      worker = new Worker(new URL("../../workers/psd.worker.ts", import.meta.url), { type: "module" });
      worker.onerror = () => finish(false);
      worker.onmessageerror = () => finish(false);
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

/** After a call the worker did not answer: every later call on the main thread. */
function giveUp(): void {
  console.warn("PSD worker failed, using the main thread");
  readiness = Promise.resolve(false);
  api = null;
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
      r = await api.read(file);
    } catch (e) {
      console.error("PSD worker read failed:", e);
      giveUp();
    }
    if (r) return unwrap(r);
  }
  const { readPsdDocument } = await import("./codec");
  return readPsdDocument(new Uint8Array(await file.arrayBuffer()));
}

/** Write a LayeredDocument as a PSD. The document's planes are TRANSFERRED to
 *  the worker when there is one: the caller must not use them afterwards. */
/** The error a failed worker write shows, carrying what went wrong. Built
 *  here because the app's ES2020 lib has no `cause` option on `Error`. */
function writeFailed(cause: unknown): Error {
  const err = new Error("The PSD couldn't be written. Export it again.");
  Object.defineProperty(err, "cause", { value: cause });
  return err;
}

export async function writePsdFile(doc: LayeredDocument): Promise<Uint8Array> {
  if ((await ensureReady()) && api) {
    try {
      return unwrap(await api.write(Comlink.transfer(doc, documentBuffers(doc))));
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
