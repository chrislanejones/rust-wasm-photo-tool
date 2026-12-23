// The V2 tool artwork (toolIconsSelected.ts) and the registry that uses it.
//
// The module is supplied artwork: 48 drawings, one per registry key, keyed by
// the manifest that came with it. The registry (toolGroups.ts) stays the only
// source of truth for which tools exist; this pins that every tile draws from
// the selected set, each drawing is used exactly once, and the drawings
// inherit the tile's color and size.
import { describe, it, expect } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ALL_SUB_TOOLS, TOOL_GROUPS, subToolByKey } from "./toolGroups";
import * as ToolIcons from "./toolIconsSelected";
import { SELECT_OBJECTS_KEY } from "./activateSubTool";

const exported = new Map(Object.entries(ToolIcons).map(([name, c]) => [c as unknown, name]));
const hidden = (r: (typeof ALL_SUB_TOOLS)[number]) =>
  !!(r.subTool as { hiddenFromRail?: boolean }).hiddenFromRail;

describe("V2 tool icons", () => {
  it("every group and sub-tool draws from the selected set, each drawing once", () => {
    const used = [
      ...TOOL_GROUPS.map((g) => g.icon),
      ...ALL_SUB_TOOLS.map((r) => r.subTool.icon),
    ];
    const names = used.map((c) => exported.get(c));
    expect(names.filter((n) => !n)).toEqual([]);
    expect(new Set(names).size).toBe(names.length);
    expect(names).toHaveLength(Object.keys(ToolIcons).length);
    expect(names).toHaveLength(48);
  });

  it("keeps the visible counts: Enhance 5, Select 6, Create 13, Edit 10, Batch 8", () => {
    const counts = Object.fromEntries(
      TOOL_GROUPS.map((g) => [
        g.id,
        ALL_SUB_TOOLS.filter((r) => r.group.id === g.id && !hidden(r)).length,
      ]),
    );
    expect(counts).toEqual({ enhance: 5, select: 6, create: 13, edit: 10, batch: 8 });
  });

  it("Select objects keeps its own drawing and stays off the rail", () => {
    const r = subToolByKey(SELECT_OBJECTS_KEY);
    expect(r && hidden(r)).toBe(true);
    expect(exported.get(r?.subTool.icon)).toBe("CreateSelectObjectsIcon");
  });

  it("draws in currentColor on a 24 × 24 box and takes the tile's class", () => {
    for (const [name, Icon] of Object.entries(ToolIcons)) {
      const svg = renderToStaticMarkup(createElement(Icon, { className: "h-full w-full" }));
      expect(svg, name).toMatch(/viewBox="0 0 24 24"/);
      expect(svg, name).toMatch(/class="h-full w-full"/);
      expect(svg, name).toMatch(/aria-hidden="true"/);
      // Ink is the tile's text color, never a fixed black or white.
      const paints = [...svg.matchAll(/(?:fill|stroke)="([^"]+)"/g)].map((m) => m[1]);
      expect(paints.filter((p) => p !== "none" && p !== "currentColor"), name).toEqual([]);
    }
  });
});
