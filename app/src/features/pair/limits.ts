// What a pairing may send (ADR-105, "Sending"). Pure, so both ends read the
// same numbers: the SENDER checks what was picked, and the RECEIVER checks the
// manifest again, because a sender can lie (photoLink.ts).
//
// The type list and the 50 MB are Transfer's (features/transfer/send.ts), not
// a copy: a photo that can go through the inbox can go over a pairing.
import { MAX_BYTES, deviceLabel, isTransferImage, type DeviceLabel } from "@/features/transfer/send";
import { KB, MB } from "@/lib/format";
import { formatNumber, t } from "@/lib/i18n";
import type { PairRole } from "./pairStore";

/** Largest single photo: Transfer's 50 MB. */
export const PAIR_FILE_MAX_BYTES = MAX_BYTES;
/** Most photos in one send. */
export const PAIR_BATCH_MAX = 50;
/** Longest file name kept on the receiving side. */
const PAIR_NAME_MAX = 200;

export interface Picked {
  name: string;
  type: string;
  size: number;
}

export interface Refusal {
  name: string;
  reason: string;
}

/** "60.0 MB, over the 50 MB limit for one photo" — Transfer's wording of size,
 *  in decimal units (#204): 50 MB is 50,000,000 bytes. */
function tooBigReason(bytes: number): string {
  const size = formatNumber(Number((bytes / MB).toFixed(1)), { minimumFractionDigits: 1, useGrouping: false });
  return t("files.pair.reason.tooBig", { size, limit: PAIR_FILE_MAX_BYTES / MB });
}

/** Why this one file can't go, or null if it can. */
export function fileRefusal(f: Picked): string | null {
  if (!isTransferImage(f)) return t("files.pair.reason.notPhoto");
  if (f.size <= 0) return t("files.pair.reason.empty");
  if (f.size > PAIR_FILE_MAX_BYTES) return tooBigReason(f.size);
  return null;
}

/** Split what was picked into what goes and what doesn't, with the reason.
 *  The first 50 that pass go; the rest are left out and said so. */
export function checkPicked<T extends Picked>(files: readonly T[]): { send: T[]; refused: Refusal[] } {
  const send: T[] = [];
  const refused: Refusal[] = [];
  for (const f of files) {
    const why = fileRefusal(f);
    if (why) refused.push({ name: f.name, reason: why });
    else if (send.length >= PAIR_BATCH_MAX) refused.push({ name: f.name, reason: t("files.pair.reason.overBatch", { max: PAIR_BATCH_MAX }) });
    else send.push(f);
  }
  return { send, refused };
}

export type PeerLabel = DeviceLabel | "Computer";

const PHONE_LABELS: ReadonlySet<string> = new Set<DeviceLabel>(["iPhone", "iPad", "Android phone", "Android tablet", "Phone"]);

/** This device's label in a manifest: a guess from the user agent, nothing
 *  stored, no fingerprinting. A computer is just "Computer". */
export function ownLabel(role: PairRole, ua: string, maxTouchPoints = 0): PeerLabel {
  return role === "computer" ? "Computer" : deviceLabel(ua, maxTouchPoints);
}

/** The other side's label, kept only when it is one of ours. The computer is
 *  "Computer" whatever it says. */
export function peerLabel(raw: unknown, peerRole: PairRole): PeerLabel {
  if (peerRole === "computer") return "Computer";
  return typeof raw === "string" && PHONE_LABELS.has(raw) ? (raw as DeviceLabel) : "Phone";
}

/** "18 MB", "2.5 MB", "300 KB" — decimal units. */
export function sizeText(bytes: number): string {
  if (bytes < MB) return t("files.pair.size.kb", { size: Math.max(1, Math.round(bytes / KB)) });
  const mb = bytes / MB;
  const size = mb >= 10 ? Math.round(mb) : Number(mb.toFixed(1));
  return t("files.pair.size.mb", { size: formatNumber(size, { useGrouping: false }) });
}

/** "4 photos (18 MB)". */
export function batchLine(count: number, bytes: number): string {
  return t("files.pair.batch", { count, size: sizeText(bytes) });
}

/** The name as the receiver keeps it: no path, trimmed, at most 200 characters. */
export function cleanName(raw: string): string {
  const base = raw.split(/[\\/]/).pop()!.trim();
  return (base || "Photo").slice(0, PAIR_NAME_MAX);
}
