// app/src/workers/psd.worker.ts
//
// The PSD codec (lib/psd/codec.ts, on ag-psd) off the main thread
// (docs/22-Native-PSD-Plan.md, Night 2). Reading a 200 MB PSD on the main
// thread froze the UI for the whole decode; here it only costs this worker.
//
// Scope: the codec and nothing else. No engine wasm, no DOM. The codec is pure
// (bytes in, planes out), which is what makes this a move and not a rewrite.
//
// Data in and out:
//   - read takes the File itself. A File crosses to a worker without copying
//     its bytes, and the main thread keeps it, so a worker that fails can be
//     replaced by a main-thread read of the same file.
//   - every plane coming back (layers, masks, the merged image) is TRANSFERRED,
//     never cloned: a 200 MB file is hundreds of MB of planes.
//   - write takes the document's planes by transfer and gives the file back
//     by transfer.
//
// A refusal (PsdError) comes back as a value, not a throw: Comlink would
// rebuild it as a plain Error, and the toast shows a PsdError's words and
// anything else as "Couldn't open …". What crosses is the message's key and
// variables: a worker has no language, so the main thread puts it in words.
//
// Main-thread facade: lib/psd/worker.ts, which keeps a main-thread fallback.

import * as Comlink from "comlink";
import { documentBuffers, type LayeredDocument } from "@/lib/layered/document";
import { readPsdDocument, writePsdDocument } from "@/lib/psd/codec";
import type { FileMessage } from "@/lib/fileMessage";
import { PsdError } from "@/lib/psd/format";

export type PsdResult<T> = { ok: true; value: T } | { ok: false; refused: FileMessage | string };

async function refusable<T>(run: () => Promise<T>): Promise<PsdResult<T>> {
  try {
    return { ok: true, value: await run() };
  } catch (e) {
    if (e instanceof PsdError) return { ok: false, refused: e.said };
    throw e;
  }
}

const psdApi = {
  /** Liveness probe: a module worker that failed to load never answers. */
  ping(): true {
    return true;
  },

  async read(file: Blob, memoryCap?: number): Promise<PsdResult<LayeredDocument>> {
    const r = await refusable(async () =>
      readPsdDocument(new Uint8Array(await file.arrayBuffer()), memoryCap === undefined ? {} : { memoryCap }),
    );
    return r.ok ? Comlink.transfer(r, documentBuffers(r.value)) : r;
  },

  async write(doc: LayeredDocument): Promise<PsdResult<Uint8Array>> {
    const r = await refusable(() => writePsdDocument(doc));
    return r.ok ? Comlink.transfer(r, [r.value.buffer as ArrayBuffer]) : r;
  },
};

export type PsdAPI = typeof psdApi;

Comlink.expose(psdApi);
