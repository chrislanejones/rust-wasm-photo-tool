// What pairing says, on each side, in each state (ADR-105). Pure, so the
// wording is tested once and both surfaces read the same lines.
import { t } from "@/lib/i18n";
import type { PairStatus } from "./connection";

/** Why this device can or cannot pair right now. */
export type PairAvailability = "ready" | "online-off" | "no-server";

export function pairAvailability(allowed: boolean, hasSignaling: boolean): PairAvailability {
  if (!allowed) return "online-off";
  return hasSignaling ? "ready" : "no-server";
}

/** The line shown while "Everything in your browser" is on. Says why, not
 *  only that: signaling talks to a server, and photos would leave the tab. */
export const onlineOffLine = () => t("files.pair.onlineOff");

export const noServerLine = () => t("files.pair.noServer");

/** "4:59" from milliseconds left. Never negative. */
export function countdown(msLeft: number): string {
  const s = Math.max(0, Math.ceil(msLeft / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

type Line = { title: string; body?: string };

const unreachable = (): Line => ({ title: t("files.pair.unreachable.title"), body: t("files.pair.unreachable.body") });
const busy = (): Line => ({ title: t("files.pair.busy.title"), body: t("files.pair.busy.body") });
const cannotStart = (): Line => ({ title: t("files.pair.cannotStart.title"), body: t("files.pair.cannotStart.body") });

/** The computer's dialog. */
export function computerLine(status: PairStatus | "idle"): Line {
  switch (status) {
    case "idle":
    case "starting":
      return { title: t("files.pair.computer.starting") };
    case "waiting":
      return { title: t("files.pair.computer.waiting.title"), body: t("files.pair.computer.waiting.body") };
    case "connecting":
      return { title: t("files.pair.computer.connecting") };
    case "connected":
      return { title: t("files.pair.connected"), body: t("files.pair.computer.connected.body") };
    case "expired":
      return { title: t("files.pair.computer.expired.title"), body: t("files.pair.computer.expired.body") };
    case "unreachable":
      return unreachable();
    case "tampered":
      return { title: t("files.pair.tampered.title"), body: t("files.pair.computer.tampered.body") };
    case "busy":
      return busy();
    case "disconnected":
      return { title: t("files.pair.computer.disconnected") };
    case "unavailable":
    case "error":
    case "stopped":
      return cannotStart();
  }
}

/** The phone's card. */
export function phoneLine(status: PairStatus | "idle"): Line {
  switch (status) {
    case "idle":
    case "starting":
    case "waiting":
    case "connecting":
      return { title: t("files.pair.phone.connecting") };
    case "connected":
      return { title: t("files.pair.connected"), body: t("files.pair.phone.connected.body") };
    case "unavailable":
    case "expired":
      return {
        title: t("files.pair.phone.expired.title"),
        body: t("files.pair.phone.expired.body"),
      };
    case "unreachable":
      return unreachable();
    case "tampered":
      return { title: t("files.pair.tampered.title"), body: t("files.pair.phone.tampered.body") };
    case "busy":
      return busy();
    case "disconnected":
      return { title: t("files.pair.phone.disconnected") };
    case "error":
    case "stopped":
      return cannotStart();
  }
}

/** States a person can do nothing about but start again. */
export function isEnded(status: PairStatus | "idle"): boolean {
  return !["idle", "starting", "waiting", "connecting", "connected"].includes(status);
}
