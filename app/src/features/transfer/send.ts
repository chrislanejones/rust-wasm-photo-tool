// The phone side of Transfer (ADR-102), as plain functions: no React, no
// engine, nothing that imports `stamp_tool`. A phone never loads the engine
// (#288), and this file is what the phone's Send to computer runs.
import { withTimeout } from "@/lib/withTimeout";
import { MB } from "@/lib/format";
import { formatNumber, t } from "@/lib/i18n";

/** One of the five labels the server keeps (convex/transfers.ts DEVICE_LABELS). */
export type DeviceLabel = "iPhone" | "iPad" | "Android phone" | "Android tablet" | "Phone";

/** The Inbox's "from" label, from the user agent. Anything unrecognized is
 *  just "Phone". An iPad on iPadOS 13+ says "Macintosh"; touch points tell it
 *  apart from a real Mac. */
export function deviceLabel(ua: string, maxTouchPoints = 0): DeviceLabel {
  if (/iPhone|iPod/.test(ua)) return "iPhone";
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && maxTouchPoints > 1)) return "iPad";
  if (/Android/.test(ua)) return /Mobile/.test(ua) ? "Android phone" : "Android tablet";
  return "Phone";
}

/** A device label as this screen shows it. The label itself is what the server
 *  and the other device keep, so it stays English. */
export function deviceName(label: string): string {
  switch (label) {
    case "Android phone":
      return t("files.device.androidPhone");
    case "Android tablet":
      return t("files.device.androidTablet");
    case "Phone":
      return t("files.device.phone");
    case "Computer":
      return t("files.device.computer");
    default:
      return label;
  }
}

const TYPE_BY_EXTENSION: Readonly<Record<string, string>> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
  heic: "image/heic",
  heif: "image/heif",
  gif: "image/gif",
  svg: "image/svg+xml",
};

/** Is this a photo Transfer takes? The file's own type, or its extension's
 *  when the browser gave none: one of the types above. Pairing (ADR-105)
 *  checks a picked file and an incoming manifest against this same list. */
export function isTransferImage(file: { name: string; type: string }): boolean {
  return TRANSFER_IMAGE_TYPES.has(uploadContentType(file).split(";")[0]!.trim().toLowerCase());
}

const TRANSFER_IMAGE_TYPES: ReadonlySet<string> = new Set(Object.values(TYPE_BY_EXTENSION));

/** What the phone's photo picker offers: `image/*` plus the HEIC extensions,
 *  which some Android pickers do not count as images. Send to computer and
 *  pairing's Send to computer both use it. */
export const PHOTO_PICKER_ACCEPT = "image/*,.heic,.heif";

/** The `Content-Type` the upload is sent with, which is what `_storage`
 *  records. The file's own type, or the extension's when the browser gave
 *  none (some Android browsers do that for HEIC). */
export function uploadContentType(file: { name: string; type: string }): string {
  if (file.type) return file.type;
  const ext = /\.([a-z0-9]+)$/i.exec(file.name)?.[1]?.toLowerCase() ?? "";
  return TYPE_BY_EXTENSION[ext] ?? "application/octet-stream";
}

/** The server's limit (convex/transfers.ts), checked here too, so a phone
 *  doesn't upload 80 MB just to be told it is too big. Decimal, like the
 *  message (#204): 50 MB is 50,000,000 bytes. The server counts 50 MiB
 *  (52,428,800), so this is never looser than it. */
export const MAX_BYTES = 50 * MB;

/** An upload's backstop: a minute, plus time for the file at a slow 100 KB/s.
 *  A flat minute (the share snapshot's) is too short for a 30 MB photo on a
 *  phone signal. */
export function uploadTimeoutMs(bytes: number): number {
  return 60_000 + Math.ceil(bytes / 100);
}

export type SendOutcome =
  | { ok: true; bytes: number; expiresAt: number }
  | { ok: false; message: string; canceled?: boolean };

/** What `sendOne` needs from Convex: the two mutations, as plain calls. */
export interface SendDeps {
  generateUploadUrl: () => Promise<string>;
  create: (args: {
    storageId: string;
    name: string;
    fromDevice: string;
  }) => Promise<{ ok: true; bytes: number; expiresAt: number } | { ok: false; message: string }>;
  fetch?: typeof fetch;
}

/** The server's refusal text, or a short line for anything else. */
function errorText(err: unknown): string {
  // ConvexError carries the readable line in `data`.
  const data = (err as { data?: unknown })?.data;
  if (typeof data === "string") return data;
  if (err instanceof Error) {
    if (/timed out/i.test(err.message)) return t("files.transfer.timedOut");
    if (/Not authenticated/i.test(err.message)) return t("files.transfer.signedOut");
    return err.message;
  }
  return t("files.transfer.unknown");
}

/**
 * Send one photo: an upload URL, the upload (canceled, not abandoned, on the
 * timer or on `signal`), then `create`. The server's answer decides; a
 * refusal comes back with its message.
 */
export async function sendOne(
  file: File,
  fromDevice: DeviceLabel,
  deps: SendDeps,
  signal?: AbortSignal,
): Promise<SendOutcome> {
  if (file.size > MAX_BYTES) {
    const size = formatNumber(Number((file.size / MB).toFixed(1)), { minimumFractionDigits: 1, useGrouping: false });
    return { ok: false, message: t("files.transfer.tooBig", { size, limit: MAX_BYTES / MB }) };
  }
  if (signal?.aborted) return { ok: false, message: t("files.transfer.canceled"), canceled: true };
  try {
    const url = await deps.generateUploadUrl();
    const abort = new AbortController();
    const onCancel = () => abort.abort();
    signal?.addEventListener("abort", onCancel);
    let resp: Response;
    try {
      resp = await withTimeout(
        (deps.fetch ?? fetch)(url, {
          method: "POST",
          headers: { "Content-Type": uploadContentType(file) },
          body: file,
          signal: abort.signal,
        }),
        uploadTimeoutMs(file.size),
        "Photo upload",
        { abort, message: "Upload timed out." },
      );
    } finally {
      signal?.removeEventListener("abort", onCancel);
    }
    if (!resp.ok) return { ok: false, message: t("files.transfer.uploadFailed", { status: resp.status }) };
    const { storageId } = (await resp.json()) as { storageId: string };
    if (signal?.aborted) {
      // Landed, but the person canceled: the row is never made, and the
      // orphan sweep collects the file (ADR-083).
      return { ok: false, message: t("files.transfer.canceled"), canceled: true };
    }
    const result = await deps.create({ storageId, name: file.name, fromDevice });
    return result.ok ? { ok: true, bytes: result.bytes, expiresAt: result.expiresAt } : { ok: false, message: result.message };
  } catch (err) {
    if (signal?.aborted) return { ok: false, message: t("files.transfer.canceled"), canceled: true };
    return { ok: false, message: errorText(err) };
  }
}

/** "4 photos sent. They'll wait 7 days." / "3 of 4 sent." */
export function resultLine(sent: number, total: number): string {
  if (total === 0) return "";
  if (sent === 0) return total === 1 ? t("files.transfer.result.noneOfOne") : t("files.transfer.result.none");
  if (sent === total) return t("files.transfer.result.all", { count: sent });
  return t("files.transfer.result.some", { count: sent, total });
}
