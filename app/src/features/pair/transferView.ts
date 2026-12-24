// What a photo transfer looks like on screen (ADR-105, "Sending"): the
// protocol's events folded into one view, and that view in words. Pure, so
// both devices and both directions read the same lines, tested once.
import { t } from "@/lib/i18n";
import { deviceName } from "@/features/transfer/send";
import { batchLine, sizeText, type Refusal } from "./limits";
import { failedText, type Dir, type IncomingOffer, type LinkEvent } from "./photoLink";
import type { PairRole } from "./pairStore";

type Progress = Extract<LinkEvent, { kind: "progress" }>;
type End = Extract<LinkEvent, { kind: "end" }>;

export interface TransferView {
  dir: Dir;
  /** preparing (sender hashing) → asking (the question is out) → moving → ended. */
  phase: "preparing" | "asking" | "moving" | "ended";
  /** Receiving: what was offered. */
  offer: IncomingOffer | null;
  /** Sending: how many, how big. */
  files: number;
  bytes: number;
  progress: Progress | null;
  end: End | null;
  /** Sending: picked, but left out by the limits. */
  refused: Refusal[];
}

/** The computer's note on what "Send to phone" sends. */
export const editsNote = () => t("files.pair.editsNote");

export function reduceTransfer(v: TransferView | null, e: LinkEvent): TransferView | null {
  const blank = (dir: Dir): TransferView => ({
    dir,
    phase: "preparing",
    offer: null,
    files: 0,
    bytes: 0,
    progress: null,
    end: null,
    refused: [],
  });
  switch (e.kind) {
    case "incoming":
      return {
        ...blank("in"),
        phase: "asking",
        offer: e.offer,
        files: e.offer.files.length,
        bytes: e.offer.files.reduce((n, f) => n + f.bytes, 0),
      };
    case "preparing":
      return { ...blank("out"), files: e.files, bytes: e.bytes, refused: v?.dir === "out" && v.phase === "preparing" ? v.refused : [] };
    case "offered":
      return { ...(v?.dir === "out" ? v : blank("out")), phase: "asking", files: e.files, bytes: e.bytes };
    case "progress":
      return { ...(v?.dir === e.dir ? v : blank(e.dir)), phase: "moving", progress: e };
    case "end":
      return { ...(v?.dir === e.dir ? v : blank(e.dir)), phase: "ended", end: e };
  }
}

export interface Bar {
  label: string;
  percent: number;
}

export interface TransferLines {
  title: string;
  body: string[];
  /** Receiving, while asked: the Accept button's text. */
  accept?: string;
  /** Show Cancel. */
  cancel: boolean;
  file?: Bar;
  total?: Bar;
  ended: boolean;
}

const pct = (done: number, of: number) => (of > 0 ? Math.min(100, Math.floor((done / of) * 100)) : 0);

function bars(p: Progress | null): Pick<TransferLines, "file" | "total"> {
  if (!p) return {};
  return {
    file: { label: t("files.pair.progress.photo", { index: p.file, total: p.files, name: p.name }), percent: pct(p.fileDone, p.fileBytes) },
    total: { label: t("files.pair.progress.size", { done: sizeText(p.totalDone), total: sizeText(p.totalBytes) }), percent: pct(p.totalDone, p.totalBytes) },
  };
}

function failedLines(end: End): string[] {
  const shown = end.failed.slice(0, 5).map((f) => t("files.pair.failed", { name: f.name, error: failedText(f) }));
  if (end.failed.length > 5) shown.push(t("files.pair.failed.more", { count: end.failed.length - 5 }));
  return shown;
}

/** The view in words, on the device whose role is `role`. */
export function transferLines(v: TransferView, role: PairRole): TransferLines {
  const peer = role === "computer" ? "phone" : "computer";
  return v.dir === "in" ? incomingLines(v, peer) : outgoingLines(v, role, peer);
}

function incomingLines(v: TransferView, peer: PairRole): TransferLines {
  const from = v.offer ? deviceName(v.offer.from) : t(`files.pair.peer.${peer}`);
  if (v.phase === "asking" && v.offer) {
    const o = v.offer;
    const body: string[] = [];
    if (o.noRoom > 0) body.push(t("files.pair.offer.noRoom", { room: o.take.length, count: o.noRoom }));
    for (const s of o.skipped.slice(0, 5)) body.push(t("files.pair.offer.skipped", { name: s.name, reason: s.reason }));
    if (o.skipped.length > 5) body.push(t("files.pair.offer.skipped.more", { count: o.skipped.length - 5 }));
    return {
      title: t("files.pair.offer.title", { from, photos: batchLine(v.files, v.bytes) }),
      body,
      accept: o.take.length < o.files.length ? t("files.pair.accept.some", { number: o.take.length }) : t("files.pair.accept"),
      cancel: false,
      ended: false,
    };
  }
  if (v.phase !== "ended" || !v.end) {
    return { title: t("files.pair.receiving", { from }), body: [], cancel: true, ended: false, ...bars(v.progress) };
  }
  const end = v.end;
  const discarded = [t("files.pair.discarded"), ...(end.added > 0 ? [t("files.pair.addedBefore", { count: end.added })] : [])].join(" ");
  switch (end.outcome) {
    case "done": {
      const body: string[] = [];
      if (end.noRoom > 0) body.push(t("files.pair.in.noRoom", { count: end.noRoom }));
      body.push(...failedLines(end));
      return {
        title: end.added > 0 ? t("files.pair.in.added", { count: end.added }) : t("files.pair.in.nothing"),
        body,
        cancel: false,
        ended: true,
      };
    }
    case "declined":
      return { title: t("files.pair.in.declined"), body: [], cancel: false, ended: true };
    case "canceled":
      return {
        title: end.by === "them" ? t("files.pair.in.canceled", { from }) : t("files.pair.canceled"),
        body: [discarded],
        cancel: false,
        ended: true,
      };
    case "disconnected":
      return { title: t("files.pair.disconnected"), body: [discarded], cancel: false, ended: true };
    case "refused":
      return {
        title: t(`files.pair.in.refused.${peer}`),
        body: end.reason ? [end.reason] : [],
        cancel: false,
        ended: true,
      };
  }
}

function outgoingLines(v: TransferView, role: PairRole, peer: PairRole): TransferLines {
  const left = v.refused.slice(0, 5).map((r) => t("files.pair.out.skipped", { name: r.name, reason: r.reason }));
  if (v.refused.length > 5) left.push(t("files.pair.out.skipped.more", { count: v.refused.length - 5 }));
  const note = role === "computer" ? [editsNote()] : [];
  if (v.phase === "preparing") {
    return { title: t("files.pair.out.preparing", { count: v.files }), body: [...left, ...note], cancel: true, ended: false };
  }
  if (v.phase === "asking") {
    return { title: t(`files.pair.out.waiting.${peer}`), body: [...left, ...note], cancel: true, ended: false };
  }
  if (v.phase === "moving" || !v.end) {
    return { title: t(`files.pair.out.sending.${peer}`), body: left, cancel: true, ended: false, ...bars(v.progress) };
  }
  const end = v.end;
  switch (end.outcome) {
    case "done": {
      const body: string[] = [];
      if (end.noRoom > 0) body.push(t(`files.pair.out.noRoom.${peer}`, { count: end.noRoom }));
      body.push(...failedLines(end), ...left);
      return {
        title: end.added === end.offered ? t("files.pair.out.sent", { count: end.added }) : t("files.pair.out.sentSome", { count: end.added, total: end.offered }),
        body,
        cancel: false,
        ended: true,
      };
    }
    case "declined": {
      const title =
        end.reason === "full"
          ? t(`files.pair.out.full.${peer}`)
          : end.reason === "busy"
            ? t(`files.pair.out.busy.${peer}`)
            : end.reason === "refused"
              ? t(`files.pair.out.refused.${peer}`)
              : t(`files.pair.out.declined.${peer}`);
      return { title, body: left, cancel: false, ended: true };
    }
    case "canceled":
      return { title: end.by === "them" ? t(`files.pair.out.canceled.${peer}`) : t("files.pair.canceled"), body: left, cancel: false, ended: true };
    case "disconnected":
      return {
        title: t("files.pair.disconnected"),
        body: [[t("files.pair.out.lost"), ...(end.added > 0 ? [t("files.pair.out.arrived", { count: end.added })] : [])].join(" ")],
        cancel: false,
        ended: true,
      };
    case "refused":
      return { title: t(`files.pair.out.refused.${peer}`), body: left, cancel: false, ended: true };
  }
}
