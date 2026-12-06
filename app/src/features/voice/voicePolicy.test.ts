// The capability policy, row for row (docs/19 Phase II, ADR-115 addendum).
// Pure: no store, no recognizer.
import { describe, expect, it } from "vitest";
import {
  resolveVoiceCapability,
  voiceReasonMessage,
  type LocalPackState,
  type VoicePolicyInput,
  type VoicePreference,
  type VoiceReason,
} from "./voicePolicy";

const input = (over: Partial<VoicePolicyInput>): VoicePolicyInput => ({
  preference: "unset",
  online: false,
  ai: false,
  recognizer: true,
  localPack: "available",
  ...over,
});

describe("the plan's table", () => {
  // AI · Online · Voice preference → listens? · on this device? · AI commands?
  const rows: [boolean, boolean, VoicePreference, boolean, boolean, boolean, VoiceReason][] = [
    [false, false, "local", true, true, false, "ok"],
    [true, false, "local", true, true, false, "ok"], // local speech; no cloud AI
    [false, true, "browser", true, false, false, "ok"], // browser speech; no generative AI
    [true, true, "browser", true, false, true, "ok"],
    [false, false, "browser", false, false, false, "remote-needs-online"],
    [true, false, "browser", false, false, false, "remote-needs-online"],
    [true, true, "local", true, true, true, "ok"],
    [false, true, "local", true, true, false, "ok"],
  ];
  it.each(rows)("ai=%s online=%s voice=%s", (ai, online, preference, canListen, processLocally, aiCommands, reason) => {
    const c = resolveVoiceCapability(input({ ai, online, preference }));
    expect(c).toMatchObject({ canListen, processLocally, aiCommands, reason });
  });

  it.each([true, false].flatMap((ai) => [true, false].map((online) => [ai, online] as const)))(
    "Off never listens (ai=%s online=%s), and neither does a device that never chose",
    (ai, online) => {
      expect(resolveVoiceCapability(input({ ai, online, preference: "off" }))).toMatchObject({
        mode: "off",
        canListen: false,
        reason: "voice-off",
      });
      expect(resolveVoiceCapability(input({ ai, online, preference: "unset" }))).toMatchObject({
        mode: "off",
        canListen: false,
        reason: "not-chosen",
      });
    },
  );
});

describe("on-device only", () => {
  const packs: [LocalPackState, boolean, VoiceReason][] = [
    ["available", true, "ok"],
    ["unknown", false, "local-checking"],
    ["unsupported", false, "local-unsupported"],
    ["downloadable", false, "local-not-installed"],
    ["downloading", false, "local-downloading"],
    ["failed", false, "local-failed"],
  ];
  it.each(packs)("pack %s → listens %s (%s)", (localPack, canListen, reason) => {
    for (const online of [true, false]) {
      const c = resolveVoiceCapability(input({ preference: "local", localPack, online }));
      expect(c).toMatchObject({ mode: "local", canListen, reason });
      // Whatever the pack says, local mode never names a remote recognizer.
      expect(c.processLocally).toBe(true);
    }
  });

  it("offers the download only with online features on, and only when there is something to fetch", () => {
    const can = (localPack: LocalPackState, online: boolean) =>
      resolveVoiceCapability(input({ preference: "local", localPack, online })).canDownloadPack;
    expect(can("downloadable", true)).toBe(true);
    expect(can("failed", true)).toBe(true);
    expect(can("downloadable", false)).toBe(false);
    expect(can("failed", false)).toBe(false);
    expect(can("available", true)).toBe(false);
    expect(can("unsupported", true)).toBe(false);
    expect(can("downloading", true)).toBe(false);
  });
});

it("no recognizer in the browser: nothing listens in either mode", () => {
  for (const preference of ["local", "browser"] as const) {
    expect(resolveVoiceCapability(input({ preference, online: true, recognizer: false }))).toMatchObject({
      canListen: false,
      reason: "no-recognizer",
    });
  }
});

it("AI commands need both ai and online, in every voice mode", () => {
  for (const preference of ["unset", "off", "local", "browser"] as const) {
    for (const ai of [true, false]) {
      for (const online of [true, false]) {
        expect(resolveVoiceCapability(input({ preference, ai, online })).aiCommands).toBe(ai && online);
      }
    }
  }
});

it("every blocked reason has words; ok has none", () => {
  const reasons: VoiceReason[] = [
    "voice-off", "not-chosen", "no-recognizer", "local-unsupported", "local-checking",
    "local-not-installed", "local-downloading", "local-failed", "remote-needs-online",
  ];
  for (const r of reasons) expect(voiceReasonMessage(r)).not.toBe("");
  expect(voiceReasonMessage("ok")).toBe("");
});
