// docs/19 2c: spoken numbers, by pattern only.
import { describe, expect, it } from "vitest";
import { matchVoiceNumber, NUMBER_PATTERNS, wordsToNumber } from "./voiceNumbers";
import { matchVoiceCommand, VOICE_PHRASES } from "./matchVoiceCommand";

describe("wordsToNumber (0–1000 only)", () => {
  it.each([
    ["twenty", 20],
    ["one hundred", 100],
    ["fifty five", 55],
    ["fifty-five", 55],
    ["a hundred and five", 105],
    ["hundred", 100],
    ["three hundred twenty", 320],
    ["nine hundred ninety nine", 999],
    ["one thousand", 1000],
    ["zero", 0],
    ["twelve", 12],
  ])("%s → %d", (words, n) => {
    expect(wordsToNumber(words)).toBe(n);
  });

  it.each(["twelve hundred", "two thousand", "five fifty", "fifty twenty", "hundred and", "brush", ""])(
    "%s → no number",
    (words) => {
      expect(wordsToNumber(words)).toBeNull();
    },
  );
});

describe("matchVoiceNumber", () => {
  const m = (said: string) => {
    const r = matchVoiceNumber(said);
    return r ? [r.command, r.value] : null;
  };

  it.each([
    ["zoom to 100", ["zoom", 100]],
    ["Zoom 50 percent", ["zoom", 50]],
    ["zoom to one hundred", ["zoom", 100]],
    ["zoom to 9000", ["zoom", 9000]],
    ["brush size 20", ["brush-size", 20]],
    ["size twenty", ["brush-size", 20]],
    ["brush size to 35", ["brush-size", 35]],
    ["opacity 50", ["opacity", 50]],
    ["Opacity fifty percent.", ["opacity", 50]],
    ["opacity 50%", ["opacity", 50]],
    ["rotate 90", ["rotate", 90]],
    ["rotate 90 degrees", ["rotate", 90]],
    ["rotate -90", ["rotate", -90]],
    ["rotate minus ninety", ["rotate", -90]],
    ["rotate left", ["rotate", -90]],
    ["rotate right", ["rotate", 90]],
    ["please rotate clockwise", ["rotate", 90]],
  ])("%s", (said, want) => {
    expect(m(said)).toEqual(want);
  });

  it.each(["zoom in", "brush size", "brush size big", "opacity twelve hundred", "rotate", "size 20 please now 5", "turn on grid"])(
    "%s is not a number command",
    (said) => {
      expect(matchVoiceNumber(said)).toBeNull();
    },
  );

  it("a number command wins over the starter table, and anything else falls through", () => {
    expect(matchVoiceCommand("zoom to 100")?.kind).toBe("number");
    expect(matchVoiceCommand("zoom in")?.kind).toBe("action");
  });

  it("every example the help sheet shows is one the matcher takes", () => {
    for (const p of NUMBER_PATTERNS) expect(matchVoiceNumber(p.say), p.say).not.toBeNull();
  });
});

describe("again and help (2a, 2e)", () => {
  it.each(["again", "one more", "do that again", "Repeat."])("%s → again", (said) => {
    const r = matchVoiceCommand(said);
    expect(r?.kind === "action" && r.action).toBe("again");
  });

  it.each(["what can I say", "help", "Help!"])("%s → help", (said) => {
    const r = matchVoiceCommand(said);
    expect(r?.kind === "action" && r.action).toBe("help");
  });

  it("are starter phrases, so the claimed-by-two check guards them", () => {
    expect(VOICE_PHRASES.again).toContain("again");
    expect(VOICE_PHRASES.help).toContain("what can i say");
  });
});
