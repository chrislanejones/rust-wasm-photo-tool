// ===== FILE: app/src/features/tools/activateSubTool.ts =====
// Turning a sub-tool into app state, and reading back which one is lit.
//
// Split out of toolGroups.ts on purpose: that file is DATA (importable by
// anything, including tests, with no store edge), this one is the ACTION and
// necessarily talks to Zustand.
//
// Everything here goes through the same store setters the panels and the rail
// already use — `setActiveTool`, `setModeOf`, `setColorPickerActive`,
// `setToolSettings`. There is no privileged path: activating a sub-tool does
// exactly what a user clicking the equivalent controls by hand would do, which
// is what keeps the restructure behavior-preserving.
import { useCallback } from "react";
import { isNetworkPathAllowed } from "@/lib/networkPaths";
import { useToolStore } from "@/stores/useToolStore";
import type { ToolState } from "@/stores/useToolStore";
import { useUIStore } from "@/stores/useUIStore";
import { usePerspectiveStore } from "@/stores/usePerspectiveStore";
import type { PerspectiveTarget } from "@/lib/perspectiveTarget";
import { setModeOf, selectModeOf } from "./toolModes";
import {
  ALL_SUB_TOOLS,
  defaultSubToolOf,
  subToolByKey,
  subToolForToolMode,
  type LiveSubTool,
  type ResolvedSubTool,
  type SubToolDefinition,
  type ToolGroupDefinition,
} from "./toolGroups";

/** The mode field a tool's sub-mode lives in, for the read-back path.
 *
 *  WAS a hand-written switch that "mirrors MODE_ACCESS in toolModes.ts",
 *  justified by needing to be usable inside a React selector. MODE_ACCESS's
 *  `select` is a plain selector, so that justification never held — and the
 *  copy went stale the moment perspective was added (no `perspective` case →
 *  `undefined` → `useActiveSubTool` rejected the stored key on every read →
 *  the Perspective tiles never lit). Delegates now; there is ONE axis. */
function modeOfTool(s: ToolState): string | undefined {
  return selectModeOf(s, s.activeTool);
}

/**
 * Activate a sub-tool: point the app at its legacy `(tool, mode)` pair, record
 * which sub-tool is lit, and apply the sub-tool's preselect if it has one.
 *
 * Imperative (getState) rather than a hook, so the rail, the router and the
 * command palette can all call the one function.
 */
export function activateSubTool(resolved: ResolvedSubTool): void {
  const { subTool, group, key } = resolved;
  // Coming Soon items carry no `tool`, so there is nothing to activate. Guard
  // rather than throw: a hand-typed route reaching here is untrusted input, and
  // the route layer already refuses these.
  if (subTool.comingSoon) return;
  // A sub-tool that sends the image to a server is not offered while the
  // "Everything in your browser" switch is on. Refused HERE, not only at the
  // tile, because the rail, a pasted route and the command palette all
  // activate through this one function.
  if (isBlockedOffline(subTool)) return;

  const store = useToolStore.getState();
  const live: LiveSubTool = subTool;

  if (store.activeTool !== live.tool) store.setActiveTool(live.tool);
  if (live.mode !== undefined) setModeOf(live.tool, live.mode);

  // The lit tile. Set even when tool+mode didn't change — that is the whole
  // point for the six Edit sub-tools that share a tool.
  store.setActiveSubTool(key);

  // ── Preselects ────────────────────────────────────────────────────────────
  // Edit › Color Picker owns the toggle; every OTHER sub-tool of the same tool
  // must turn it back off, or picking Crop after Color Picker would leave the
  // canvas in eyedropper mode with no lit tile saying so.
  const wantsColorPicker = live.preselect?.colorPicker === true;
  if (store.colorPickerActive !== wantsColorPicker) {
    store.setColorPickerActive(wantsColorPicker);
  }

  void group;
}

/** Create › Select objects — no tile of its own (`hiddenFromRail`), so the
 *  three ways in (Review › Reselect's arrow, the canvas right-click menu and
 *  bare `V`) all come through here. */
export const SELECT_OBJECTS_KEY = "create/select-objects";
export function activateSelectObjects(): void {
  const t = subToolByKey(SELECT_OBJECTS_KEY);
  if (t) activateSubTool(t);
}

/** Edit › Perspective on the whole active layer, or on one object of it —
 *  the right-click menu's "Transform layer" / "Transform object". The scope
 *  is set AFTER the tile lights, so it is the one the tool opens with. */
export const PERSPECTIVE_KEY = "edit/perspective";
export function activateTransform(target: PerspectiveTarget | null = null): void {
  const t = subToolByKey(PERSPECTIVE_KEY);
  if (!t) return;
  activateSubTool(t);
  const store = usePerspectiveStore.getState();
  if (target) store.setTarget(target);
  else store.setScope("layer");
}

/** Activate a group's rail tile — its first live sub-tool. */
export function activateGroup(group: ToolGroupDefinition): void {
  const first = defaultSubToolOf(group);
  const resolved = ALL_SUB_TOOLS.find(
    (r) => r.group.id === group.id && r.subTool.id === first.id,
  );
  if (resolved) activateSubTool(resolved);
}

/**
 * REACTIVE read of the lit sub-tool.
 *
 * `activeSubTool` is authoritative when it still agrees with the live
 * `(tool, mode)` pair. It can fall out of agreement three ways, all of them
 * normal: a reload (the field isn't persisted), a legacy route or `TOOL_BY_KEY`
 * digit that sets the tool directly, or a panel's own mode toggle — notably
 * AISettings', whose four modes straddle Create and Enhance. In every one of
 * those cases the `(tool, mode)` pair is the truth and the key is stale, so we
 * re-derive.
 */
export function useActiveSubTool(): ResolvedSubTool | undefined {
  return useToolStore(useCallback((s: ToolState) => litSubTool(s), []));
}

/** The lit sub-tool for a given store state — the one derivation behind the
 *  reactive read above, the imperative switch-off handler below, and the
 *  router's `readRoute` (which kept its own copy, and its own mode switch, until
 *  that copy lost Perspective and Effects the way this file's once did). */
export function litSubTool(s: ToolState): ResolvedSubTool | undefined {
  const stored = subToolByKey(s.activeSubTool);
  const mode = modeOfTool(s);
  if (
    stored &&
    !stored.subTool.comingSoon &&
    stored.subTool.tool === s.activeTool &&
    (stored.subTool.mode === undefined || stored.subTool.mode === mode)
  ) {
    return stored;
  }
  return subToolForToolMode(s.activeTool, mode);
}

/** True when this sub-tool needs the online-features switch and it is off.
 *  `requiresNetwork` is the one honest list of what leaves the tab
 *  (toolGroups.ts), so this reads it rather than naming tools. */
export function isBlockedOffline(
  subTool: SubToolDefinition,
  onlineFeaturesEnabled = useUIStore.getState().onlineFeaturesEnabled,
): boolean {
  return (
    !subTool.comingSoon &&
    subTool.requiresNetwork === true &&
    subTool.openOffline !== true &&
    !isNetworkPathAllowed("ai_processing", onlineFeaturesEnabled)
  );
}

// Turning the switch OFF while a server-backed sub-tool is lit moves to its
// group's first sub-tool (Enhance › Resize, Create › Brush — both local), the
// way picking any other tile would. Leaving it lit would show a tile the rail
// says is not offered, over a panel whose buttons all refuse.
//
// A store subscription rather than a line in the setter, because the switch
// lives in two places (the New dialog and Settings › Security) and both call
// the store directly; this is the one spot that sees every change.
useUIStore.subscribe((state, prev) => {
  if (!prev.onlineFeaturesEnabled || state.onlineFeaturesEnabled) return;
  const lit = litSubTool(useToolStore.getState());
  if (lit && isBlockedOffline(lit.subTool, false)) activateGroup(lit.group);
});

/** REACTIVE read of the lit group — whichever owns the lit sub-tool. */
export function useActiveGroup(): ToolGroupDefinition | undefined {
  return useActiveSubTool()?.group;
}
