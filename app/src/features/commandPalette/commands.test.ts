// ===== FILE: app/src/features/commandPalette/commands.test.ts =====
// The registry is the navigation SSOT: Alt+, and a pasted link have to arrive
// at the same place by the same road. These tests pin that — every navigating
// entry lands the app on the route its label promises, and the routing entries
// the status bar advertises actually exist.
//
// Since v7.51 the palette speaks GROUPS and SUB-TOOLS, built from
// `toolGroups.ts`. It used to walk `TOOLS` plus the sub-mode table, which meant
// it spoke in legacy tool names and printed the tool's label twice for any tool
// whose first mode shared its name — the "Paint › Paint" row.
import { describe, it, expect, beforeEach, vi } from "vitest";
import { buildPaletteCommands, RECENT_PROJECT_COMMAND, type PaletteCommand } from "./commands";
import { useToolStore } from "@/stores/useToolStore";
import { useUIStore } from "@/stores/useUIStore";
import { currentHash } from "@/features/routing";
import { LIVE_SUB_TOOLS, TOOL_GROUPS } from "@/features/tools/toolGroups";

const build = (photoCount = 1) => buildPaletteCommands({ photoCount });
const byId = (cmds: PaletteCommand[], id: string) => cmds.find((c) => c.id === id);

beforeEach(() => {
  useToolStore.setState({
    activeTool: "compress",
    activeSubTool: "enhance/compress",
    brushMode: "paint",
    selectionKind: "wand",
    shapesMode: "shapes",
    eraserMode: "brush",
    textMode: "text",
    stampSubMode: "clone",
    batchMode: "logo",
    colorPickerActive: false,
  });
  useUIStore.setState({ settingsOpen: false, settingsTab: "general" });
});

describe("the registry navigates via routes", () => {
  it("a jump-to-GROUP entry lands on that group's first live sub-tool", () => {
    byId(build(), "group.create")!.run();
    expect(useToolStore.getState().activeTool).toBe("brush");
    expect(currentHash()).toBe("#/create/brush");
  });

  it("a jump-to-SUB-TOOL entry lands on that sub-tool's route", () => {
    byId(build(), "sub.create.blur-brush")!.run();
    expect(useToolStore.getState().activeTool).toBe("brush");
    expect(useToolStore.getState().brushMode).toBe("blur");
    expect(currentHash()).toBe("#/create/blur-brush");
  });

  it("a settings entry lands on that pane's route", () => {
    byId(build(), "settings.security")!.run();
    expect(currentHash()).toBe("#/settings/security");
  });

  it("the three Edit sub-tools sharing `crop` get THREE distinct routes", () => {
    // The old grammar collapsed these onto one URL, so the palette could offer
    // three rows that all went to the same place.
    const cmds = build();
    const hashes = ["crop", "transform", "color-picker"].map((id) => {
      byId(cmds, `sub.edit.${id}`)!.run();
      return currentHash();
    });
    expect(hashes).toEqual(["#/edit/crop", "#/edit/transform", "#/edit/color-picker"]);
    expect(new Set(hashes).size).toBe(3);
  });

  it("every navigating entry produces a route the URL can express", () => {
    const cmds = build(2).filter(
      (c) => c.group === "tools" && !c.disabled,
    );
    expect(cmds.length).toBeGreaterThan(0);
    for (const cmd of cmds) {
      cmd.run();
      const hash = currentHash();
      expect(hash.startsWith("#/")).toBe(true);
      expect(hash).not.toContain("undefined");
    }
  });
});

describe("entries come from the group registry", () => {
  it("emits exactly one entry per group", () => {
    const cmds = build(2);
    for (const group of TOOL_GROUPS) {
      expect(byId(cmds, `group.${group.id}`)).toBeDefined();
    }
    expect(cmds.filter((c) => c.id.startsWith("group.")).length).toBe(
      TOOL_GROUPS.length,
    );
  });

  it("emits exactly one entry per LIVE sub-tool", () => {
    const cmds = build(2);
    for (const { group, subTool } of LIVE_SUB_TOOLS) {
      expect(byId(cmds, `sub.${group.id}.${subTool.id}`)).toBeDefined();
    }
    expect(cmds.filter((c) => c.id.startsWith("sub.")).length).toBe(
      LIVE_SUB_TOOLS.length,
    );
  });

  it("labels a sub-tool 'Group › Sub-tool', never the legacy tool name", () => {
    const cmds = build();
    expect(byId(cmds, "sub.create.brush")!.label).toBe("Create › Brush");
    expect(byId(cmds, "sub.enhance.compress")!.label).toBe(
      "Enhance › Resize & Compress",
    );
    // The regression this replaces: the old loop produced "Paint › Paint".
    expect(cmds.some((c) => c.label === "Paint › Paint")).toBe(false);
    expect(cmds.some((c) => /^(\w+) › \1$/.test(c.label))).toBe(false);
  });

  it("offers no entry for a Coming Soon sub-tool", () => {
    const cmds = build(2);
    expect(byId(cmds, "sub.edit.ruler")).toBeUndefined();
    // Perspective went live in v8.42, so it must now be the opposite: PRESENT.
    // Kept here rather than moved away so the pair reads as one rule.
    expect(byId(cmds, "sub.edit.perspective")).toBeDefined();
  });

  it("no entry speaks a legacy tool id in its own id", () => {
    // Guards the drift back: ids are group/sub-tool now.
    const cmds = build(2).filter((c) => c.group === "tools");
    for (const c of cmds) {
      expect(c.id).toMatch(/^(group|sub)\./);
    }
  });
});

describe("Batch gating matches the rail and the router", () => {
  it("Batch entries are disabled with fewer than 2 photos", () => {
    const one = build(1);
    expect(byId(one, "group.batch")!.disabled).toBe(true);
    expect(byId(one, "sub.batch.logo")!.disabled).toBe(true);
  });

  it("…and enabled once there are 2+", () => {
    const two = build(2);
    expect(byId(two, "group.batch")!.disabled).toBe(false);
    expect(byId(two, "sub.batch.logo")!.disabled).toBe(false);
  });
});

describe("sub-tools that were previously unreachable", () => {
  it("OCR is a first-class entry now", () => {
    // OCR uploads the image, so it only runs with online features on —
    // the off case is pinned in features/tools/onlineGate.test.ts.
    useUIStore.setState({ onlineFeaturesEnabled: true });
    byId(build(), "sub.create.ocr")!.run();
    expect(useToolStore.getState().activeTool).toBe("text");
    expect(useToolStore.getState().textMode).toBe("ocr");
    expect(currentHash()).toBe("#/create/ocr");
  });

  it("Magic Eraser selects its mode as well as navigating", () => {
    byId(build(), "sub.create.magic-eraser")!.run();
    expect(useToolStore.getState().activeTool).toBe("ai");
    expect(useToolStore.getState().eraserMode).toBe("magic");
  });

  it("Color Picker arms the eyedropper, the way the rail tile does", () => {
    byId(build(), "sub.edit.color-picker")!.run();
    expect(useToolStore.getState().colorPickerActive).toBe(true);
  });

  it("…and moving to another Edit sub-tool disarms it again", () => {
    const cmds = build();
    byId(cmds, "sub.edit.color-picker")!.run();
    byId(cmds, "sub.edit.crop")!.run();
    expect(useToolStore.getState().colorPickerActive).toBe(false);
  });
});

// ── destructive (ADR-115 §5) ─────────────────────────────────────────────────
// Voice runs a palette command the moment the phrase ends, unless it is marked
// `destructive`; then it asks first. So every command has to be on one side on
// purpose. This is the audit from ADR-115: each static id below was read and
// found to open, toggle, navigate or be its own undo. A NEW id fails here until
// it is added to one list or the other.
//
// `group.*` and `sub.*` are built from toolGroups.ts and only open a tool.
// Open Recent entries are built from the recent projects list and only open a
// project or show its photo (checked in "project commands").
const AUDITED_NOT_DESTRUCTIVE = [
  "settings.open",
  "settings.security",
  "settings.sync",
  "settings.shared",
  "settings.beta",
  "settings.plugins",
  "settings.toggle-rulers",
  "settings.toggle-grid",
  "settings.theme-dark",
  "settings.theme-light",
  "settings.theme-system",
  "action.new",
  "action.export",
  // .ihorse (ADR-117): Save writes a new file and changes nothing; Open adds
  // a new photo and never replaces the open one.
  "action.save-project",
  // Night 4: writes into a file the person picks; changes nothing open.
  "action.save-project-as",
  "action.open-project",
  "action.open-psd",
  "action.export-psd",
  "action.undo",
  "action.redo",
  "action.toggle-tools",
  "action.toggle-gallery",
  "action.toggle-history",
  "action.copy-link",
  "action.goto",
  "action.shortcuts",
  "action.current-image",
];
/** Commands that delete or replace work without a normal undo. None today. */
const AUDITED_DESTRUCTIVE: string[] = [];

describe("every command is audited as destructive or not (voice confirms the destructive ones)", () => {
  const cmds = buildPaletteCommands({
    photoCount: 3,
    onlineFeatures: true,
    prefs: { rulers: false, grid: false, theme: "dark", set: () => {} },
    actions: { undo: () => {}, redo: () => {} },
    promptRoute: () => {},
  });
  const statics = cmds.filter((c) => !c.id.startsWith("group.") && !c.id.startsWith("sub."));

  it("no static command is unaudited", () => {
    const audited = new Set([...AUDITED_NOT_DESTRUCTIVE, ...AUDITED_DESTRUCTIVE]);
    expect(statics.map((c) => c.id).filter((id) => !audited.has(id))).toEqual([]);
  });

  it("the destructive ones say so, and only they do", () => {
    for (const c of cmds) {
      expect(!!c.destructive, c.id).toBe(AUDITED_DESTRUCTIVE.includes(c.id));
    }
  });
});

// ── Save / Open Project (.ihorse, ADR-117 Night 2) ──────────────────────────
describe("project commands", () => {
  const project = {
    save: vi.fn(),
    saveAs: vi.fn(),
    open: vi.fn(),
    savePsd: vi.fn(),
    openPsd: vi.fn(),
    openFile: vi.fn(),
    show: vi.fn(),
  };
  it("are off until useImageSession registers them, and Save needs a photo", () => {
    const none = buildPaletteCommands({ photoCount: 1 });
    expect(byId(none, "action.save-project")!.disabled).toBe(true);
    expect(byId(none, "action.open-project")!.disabled).toBe(true);
    const empty = buildPaletteCommands({ photoCount: 0, project });
    expect(byId(empty, "action.save-project")!.disabled).toBe(true);
    expect(byId(empty, "action.open-project")!.disabled).toBe(false);
  });
  it("run the registered handlers", () => {
    const cmds = buildPaletteCommands({ photoCount: 1, project });
    byId(cmds, "action.save-project")!.run();
    byId(cmds, "action.save-project-as")!.run();
    byId(cmds, "action.open-project")!.run();
    expect(project.save).toHaveBeenCalledTimes(1);
    expect(project.saveAs).toHaveBeenCalledTimes(1);
    expect(project.open).toHaveBeenCalledTimes(1);
  })
  it("Open PSD… and Export as PSD run their handlers, and Export needs a photo (docs/22)", () => {
    const empty = buildPaletteCommands({ photoCount: 0, project });
    expect(byId(empty, "action.export-psd")!.disabled).toBe(true);
    expect(byId(empty, "action.open-psd")!.disabled).toBe(false);
    const cmds = buildPaletteCommands({ photoCount: 1, project });
    byId(cmds, "action.open-psd")!.run();
    byId(cmds, "action.export-psd")!.run();
    expect(project.openPsd).toHaveBeenCalledTimes(1);
    expect(project.savePsd).toHaveBeenCalledTimes(1);
    // "photoshop" finds the built-in commands, not Settings → Plugins.
    expect(byId(cmds, "action.open-psd")!.keywords).toContain("photoshop");
    expect(byId(cmds, "settings.plugins")!.keywords).not.toContain("photoshop");
  });
  it("one Open Recent per recent project, newest first, each opening its own (ADR-117 §9)", () => {
    const openRecent = vi.fn();
    const recentProjects = [
      { id: "a1", name: "Card.ihorse" },
      { id: "b2", name: "Trip.ihorse" },
    ];
    const cmds = buildPaletteCommands({ photoCount: 0, project, recentProjects, openRecent });
    const recent = cmds.filter((c) => c.id.startsWith(RECENT_PROJECT_COMMAND));
    expect(recent.map((c) => [c.id, c.label])).toEqual([
      ["action.open-recent-project.a1", "Open Recent: Card.ihorse"],
      ["action.open-recent-project.b2", "Open Recent: Trip.ihorse"],
    ]);
    expect(recent[1].keywords).toContain("Trip.ihorse");
    expect(recent.every((c) => !c.disabled && !c.destructive)).toBe(true);
    recent[1].run();
    expect(openRecent).toHaveBeenCalledWith("b2");
    // Before useImageSession registers, as Open Project.
    const early = buildPaletteCommands({ photoCount: 0, recentProjects, openRecent });
    expect(early.filter((c) => c.id.startsWith(RECENT_PROJECT_COMMAND)).every((c) => c.disabled)).toBe(true);
  });
});

describe("the panel entries", () => {
  it("pick the dock's tab where the dock is showing", () => {
    vi.stubGlobal("window", { innerWidth: 1200 });
    try {
      useUIStore.setState({ masterTab: "tools", showHistory: false });
      byId(build(), "action.toggle-history")!.run();
      expect(useUIStore.getState().masterTab).toBe("review");
      expect(useUIStore.getState().showHistory).toBe(false);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
