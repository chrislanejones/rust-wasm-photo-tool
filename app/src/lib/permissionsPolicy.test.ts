import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/**
 * The app's Permissions-Policy (ADR-048, ADR-115).
 *
 * ADR-048 turned camera, microphone and geolocation off. ADR-115 turns the
 * microphone back on for THIS ORIGIN ONLY, for voice commands. This test pins
 * all three, so a snippet pasted in later (`camera=(self)`, `microphone=*`)
 * fails here instead of shipping. Like cspInlineHash.test.ts it reads the one
 * config that serves the app in production: vercel.json.
 */
const ROOT = resolve(__dirname, "../../..");
const config = JSON.parse(readFileSync(resolve(ROOT, "vercel.json"), "utf8")) as {
  headers: { source: string; headers: { key: string; value: string }[] }[];
};

function policies(): string[] {
  return config.headers.flatMap((h) =>
    h.headers.filter((x) => x.key.toLowerCase() === "permissions-policy").map((x) => x.value),
  );
}

function directives(value: string): Map<string, string> {
  return new Map(
    value.split(",").map((d) => {
      const [k, ...v] = d.trim().split("=");
      return [k!.trim(), v.join("=").trim()] as const;
    }),
  );
}

describe("Permissions-Policy (vercel.json)", () => {
  it("is sent exactly once, on every path", () => {
    const all = config.headers.filter((h) =>
      h.headers.some((x) => x.key.toLowerCase() === "permissions-policy"),
    );
    expect(all).toHaveLength(1);
    expect(all[0]!.source).toBe("/(.*)");
    // And once inside that block: a second entry would go unchecked below.
    expect(policies()).toHaveLength(1);
  });

  it("allows the microphone for this origin only (voice commands, ADR-115)", () => {
    expect(directives(policies()[0]!).get("microphone")).toBe("(self)");
  });

  it("keeps camera and geolocation off (ADR-048)", () => {
    const d = directives(policies()[0]!);
    expect(d.get("camera")).toBe("()");
    expect(d.get("geolocation")).toBe("()");
  });
});
