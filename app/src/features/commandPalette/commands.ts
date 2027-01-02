// ===== FILE: app/src/features/commandPalette/commands.ts =====
// The typed palette-command registry — and, since routing landed, the SSOT for
// navigation. Every entry is { id, label, group, keywords, run() } plus display
// extras (icon, shortcut hint) and a `disabled` precondition.
//
// SOURCES (in priority order):
//   1. TOOL_MODULES — the tool registry (features/tools/toolModules.ts).
//   2. features/tools/toolModes.ts — the sub-mode axis, registry-first with
//      hand-written lists for the not-yet-migrated tools. That table used to
//      live in this file; it moved out when the router needed the same
//      knowledge, because the alternative was two copies of it.
//
// NAVIGATION. Any entry that moves the user calls navigateTo() — it applies the
// route to the stores AND writes the URL. The palette does not touch
// setActiveTool / setBrushMode / openSettings directly. Alt+, a pasted link,
// and the Back button are three front doors onto one road; a second, private
// path is exactly how the address bar starts lying about where you are.
//
// run() routes through Zustand stores and the router only — no window
// CustomEvents (forbidden), no AppShell coupling.
import {
  Activity,
  Download,
  FolderOpen,
  History,
  ImagePlus,
  Keyboard,
  Images,
  Link2,
  Monitor,
  Moon,
  Navigation,
  PanelLeft,
  Ruler,
  Settings,
  Shield,
  RefreshCw,
  Save,
  Share2,
  Beaker,
  Puzzle,
  Sun,
} from "lucide-react";
import { toast } from "sonner";
import { inEnglish, t } from "@/lib/i18n";
import type { ThemeChoice } from "@/lib/preferences";
import type { ToolGroupId } from "@/features/tools/toolGroups";
import type { SettingsTab } from "@/components/SubscriptionButton";
import {
  TOOL_GROUPS,
  LIVE_SUB_TOOLS,
} from "@/features/tools/toolGroups";
import { togglePanel } from "@/lib/togglePanel";
import { useUIStore } from "@/stores/useUIStore";
import { navigateTo, currentRouteUrl, currentRouteLabel } from "@/features/routing";
import { isBlockedOffline } from "@/features/tools/activateSubTool";
import type { FeatureDefinition } from "@/features/registry/defineFeature";
import { redoFeature, undoFeature } from "@/features/history/undoRedo.feature";
import type { ProjectActions } from "./paletteActions";

/** The id prefix of a recent project's entry; the rest is the list's id. */
export const RECENT_PROJECT_COMMAND = "action.open-recent-project.";

export type PaletteGroup = "tools" | "settings" | "actions";

export interface PaletteCommand {
  /** Stable id — persisted in useUIStore.recentCommands; never rename. */
  id: string;
  label: string;
  group: PaletteGroup;
  /** Extra fuzzy-match terms beyond the label (cmdk `keywords`). */
  keywords: string[];
  icon?: React.ComponentType<{ className?: string }>;
  /** Display-only shortcut hint (the binding lives in useKeyboardShortcuts). */
  shortcut?: string;
  /** Precondition failed (e.g. Batch needs 2+ photos) — rendered but inert. */
  disabled?: boolean;
  /** Leave the palette open after running. For entries that hand the palette
   *  back to you rather than taking you somewhere (Go to route… re-arms the
   *  search field as a jump box). */
  keepOpen?: boolean;
  /** Deletes or replaces work without a normal undo (a layer, a photo, a
   *  revert to original). Voice asks "Say yes or press Enter" before running
   *  one (ADR-115). None today; commands.test.ts makes every command decide. */
  destructive?: boolean;
  run: () => void;
}

/** Live app context the registry builder needs. The optional fields are
 *  plumbing the palette provides — until provided, their entries render
 *  disabled. */
interface PaletteContext {
  photoCount: number;
  /** `useUIStore.onlineFeaturesEnabled`. Absent reads as OFF — the shipped
   *  default — so a caller that forgets it can only under-offer, never offer
   *  an upload the switch has turned off. */
  onlineFeatures?: boolean;
  /** Rulers/grid/theme hot-toggles (preferences live outside Zustand —
   *  usePreferences broadcasts commits to every instance, AppShell included). */
  prefs?: {
    rulers: boolean;
    grid: boolean;
    theme: ThemeChoice;
    set: (
      patch: Partial<{ rulers: boolean; grid: boolean; theme: ThemeChoice }>,
    ) => void;
  };
  /** AppShell-scoped session handlers, bridged via useKeyboardShortcuts. */
  actions?: { undo: () => void; redo: () => void; openExport?: () => void } | null;
  /** Save / Open Project (.ihorse), bridged via useImageSession. */
  project?: ProjectActions | null;
  /** Recent projects, newest first (ADR-117 §9), and how to open one. */
  recentProjects?: readonly { id: string; name: string }[];
  openRecent?: (id: string) => void;
  /** Turn the palette's own search field into a route jump box (prefills it
   *  with `#/`). Provided by CommandPalette. */
  promptRoute?: () => void;
}

/** Copy a link to whatever view you're looking at.
 *
 *  Clipboard access fails on an insecure origin or a denied permission — in
 *  which case show the URL instead of a failure, so the link is still
 *  selectable by hand. Same fallback the share dialog already uses. */
async function copyRouteLink(): Promise<void> {
  const url = currentRouteUrl();
  try {
    await navigator.clipboard.writeText(url);
    toast.success(t("toast.link.copied"), { description: currentRouteLabel() });
  } catch {
    toast.info(url, { description: t("toast.link.copyBlocked") });
  }
}

// ── Navigation ───────────────────────────────────────────────────────────────
// Every entry that MOVES the user goes through navigateTo(). It applies the
// route to the stores and records it in the URL, so Alt+, and a pasted link
// arrive by the same road and the address bar never lies about where you are.
// The palette does NOT call setActiveTool / setBrushMode / openSettings itself:
// a second navigation path is precisely how the URL and the app desync.
const jumpToSubTool = (group: ToolGroupId, subTool: string) =>
  navigateTo({ kind: "tool", group, subTool });

/** Settings panes are routes too (`#/settings/security`). */
const openSettingsTab = (tab: SettingsTab) => navigateTo({ kind: "settings", tab });

/** A palette entry's id, name, icon, hint and search terms from the feature's
 *  definition (features/registry/defineFeature.ts). The entry keeps its own
 *  `run` and `disabled`: those depend on the palette's context. */
function fromFeature(
  f: FeatureDefinition & { placement: { commandPalette: NonNullable<FeatureDefinition["placement"]["commandPalette"]> } },
): Pick<PaletteCommand, "id" | "label" | "group" | "keywords" | "icon" | "shortcut"> {
  return {
    id: f.id,
    label: f.label,
    group: f.placement.commandPalette.group,
    keywords: [...f.placement.commandPalette.keywords],
    icon: f.icon,
    shortcut: f.shortcut,
  };
}

/** Every command, named in the person's language. When that isn't English,
 *  each also answers to its English name and search terms: a tutorial's "Clone
 *  Stamp" still finds it. */
export function buildPaletteCommands(ctx: PaletteContext): PaletteCommand[] {
  const english = inEnglish(() => commandsFor(ctx));
  return commandsFor(ctx).map((c, i) => {
    const { label, keywords } = english[i]!;
    const missing = [label, ...keywords].filter((word) => word !== c.label && !c.keywords.includes(word));
    return missing.length > 0 ? { ...c, keywords: [...c.keywords, ...missing] } : c;
  });
}

function commandsFor(ctx: PaletteContext): PaletteCommand[] {
  const ui = () => useUIStore.getState();
  const commands: PaletteCommand[] = [];

  // ── Tools: one entry per GROUP ───────────────────────────────────────────
  // Jumping to a group lands on its first live sub-tool, same as clicking its
  // rail tile — the palette and the rail share `activateSubTool` underneath.
  for (const group of TOOL_GROUPS) {
    const first = group.subTools.find((sub) => !sub.comingSoon);
    if (!first) continue;
    commands.push({
      id: `group.${group.id}`,
      label: group.label,
      group: "tools",
      keywords: [group.description],
      icon: group.icon,
      shortcut: group.shortcutKey,
      // Batch needs 2+ photos — mirrors the rail's disabled tile and the
      // router's own guard, so all three agree.
      disabled: group.id === "batch" && ctx.photoCount <= 1,
      run: () => jumpToSubTool(group.id, first.id),
    });
  }

  // ── Tools: one entry per SUB-TOOL ────────────────────────────────────────
  // Labeled "Create › Brush", not "Paint › Paint". The old loop walked TOOLS
  // and the sub-mode table, so it spoke in legacy tool names and printed the
  // tool's label twice for any tool whose first mode shared its name. One
  // source now: the group registry.
  //
  // Coming Soon sub-tools are absent by construction — LIVE_SUB_TOOLS filters
  // them — so Perspective and Ruler can't be reached from here.
  for (const { group, subTool } of LIVE_SUB_TOOLS) {
    commands.push({
      id: `sub.${group.id}.${subTool.id}`,
      label: `${group.label} › ${subTool.label}`,
      group: "tools",
      keywords: [...subTool.keywords, group.label, subTool.description],
      icon: subTool.icon,
      disabled:
        (group.id === "batch" && ctx.photoCount <= 1) ||
        isBlockedOffline(subTool, ctx.onlineFeatures === true),
      run: () => jumpToSubTool(group.id, subTool.id),
    });
  }

  // ── Settings ─────────────────────────────────────────────────────────────
  commands.push(
    {
      id: "settings.open",
      label: t("commands.command.openSettings"),
      group: "settings",
      keywords: ["preferences", "options", "general"],
      icon: Settings,
      shortcut: "Alt+S",
      run: () => openSettingsTab("general"),
    },
    {
      id: "settings.security",
      label: t("commands.command.security"),
      group: "settings",
      keywords: ["security", "exif", "privacy", "metadata", "gps",
        "online", "offline", "network", "ai"],
      icon: Shield,
      run: () => openSettingsTab("security"),
    },
    {
      id: "settings.sync",
      label: t("commands.command.sync"),
      group: "settings",
      keywords: ["sync", "devices", "phone", "account", "cloud", "forget",
        "send", "turn off sync"],
      icon: RefreshCw,
      run: () => openSettingsTab("sync"),
    },
    {
      id: "settings.shared",
      label: t("commands.command.shared"),
      group: "settings",
      keywords: ["share", "shared", "links", "views", "revoke", "pause", "expire"],
      icon: Share2,
      run: () => openSettingsTab("shared"),
    },
    {
      id: "settings.beta",
      label: t("commands.command.beta"),
      group: "settings",
      keywords: ["beta", "experiment", "preview", "early", "smart brush",
        "webgpu", "gpu"],
      icon: Beaker,
      run: () => openSettingsTab("beta"),
    },
    {
      id: "settings.plugins",
      label: t("commands.command.plugins"),
      group: "settings",
      keywords: ["plugins", "plugin", "extensions", "add-ons",
        "formats", "import", "export", "add plugin"],
      icon: Puzzle,
      run: () => openSettingsTab("plugins"),
    },
    {
      id: "settings.toggle-rulers",
      label: t(ctx.prefs?.rulers ? "commands.command.rulers.hide" : "commands.command.rulers.show"),
      group: "settings",
      keywords: ["ruler", "toggle rulers", "measure"],
      icon: Ruler,
      disabled: !ctx.prefs,
      run: () => {
        const p = ctx.prefs;
        if (p) p.set({ rulers: !p.rulers });
      },
    },
    {
      id: "settings.toggle-grid",
      label: t(ctx.prefs?.grid ? "commands.command.grid.hide" : "commands.command.grid.show"),
      group: "settings",
      keywords: ["grid", "toggle grid", "overlay", "golden ratio"],
      icon: Ruler,
      disabled: !ctx.prefs,
      run: () => {
        const p = ctx.prefs;
        if (p) p.set({ grid: !p.grid });
      },
    },
    {
      id: "settings.theme-dark",
      label: t("commands.command.themeDark"),
      group: "settings",
      keywords: ["dark mode", "appearance", "theme"],
      icon: Moon,
      disabled: !ctx.prefs || ctx.prefs.theme === "dark",
      run: () => ctx.prefs?.set({ theme: "dark" }),
    },
    {
      id: "settings.theme-light",
      label: t("commands.command.themeLight"),
      group: "settings",
      keywords: ["light mode", "appearance", "theme"],
      icon: Sun,
      disabled: !ctx.prefs || ctx.prefs.theme === "light",
      run: () => ctx.prefs?.set({ theme: "light" }),
    },
    {
      id: "settings.theme-system",
      label: t("commands.command.themeSystem"),
      group: "settings",
      keywords: ["system theme", "appearance", "auto"],
      icon: Monitor,
      disabled: !ctx.prefs || ctx.prefs.theme === "system",
      run: () => ctx.prefs?.set({ theme: "system" }),
    },
  );

  // ── Actions ──────────────────────────────────────────────────────────────
  commands.push(
    {
      id: "action.new",
      label: t("commands.command.new"),
      group: "actions",
      keywords: ["new document", "upload", "open", "import", "add photo"],
      icon: ImagePlus,
      shortcut: "Alt+N",
      run: () => ui().setShowUpload(true),
    },
    {
      id: "action.export",
      label: t("commands.command.export"),
      group: "actions",
      keywords: ["download", "save", "export"],
      icon: Download,
      shortcut: "Alt+E",
      disabled: ctx.photoCount === 0,
      run: () => (ctx.actions?.openExport ?? (() => ui().setExportDialogOpen(true)))(),
    },
    {
      id: "action.save-project",
      label: t("commands.command.saveProject"),
      group: "actions",
      keywords: ["ihorse", "project", "save", "layers", "keep editing", "native"],
      icon: Save,
      shortcut: "Ctrl+S",
      disabled: !ctx.project || ctx.photoCount === 0,
      run: () => ctx.project?.save(),
    },
    {
      id: "action.save-project-as",
      label: t("commands.command.saveProjectAs"),
      group: "actions",
      keywords: ["ihorse", "project", "save as", "copy", "new file", "layers"],
      icon: Save,
      shortcut: "Ctrl+Shift+S",
      disabled: !ctx.project || ctx.photoCount === 0,
      run: () => ctx.project?.saveAs(),
    },
    {
      id: "action.open-project",
      label: t("commands.command.openProject"),
      group: "actions",
      keywords: ["ihorse", "project", "open", "load", "continue editing"],
      icon: FolderOpen,
      shortcut: "Ctrl+O",
      disabled: !ctx.project,
      run: () => ctx.project?.open(),
    },
    // One per recent project (ADR-117 §9). The id is the file's own, kept
    // while it stays on the list, so Most used can count it. Only opens, or
    // shows the photo that already has the file: never destructive.
    ...(ctx.recentProjects ?? []).map(
      (p): PaletteCommand => ({
        id: `${RECENT_PROJECT_COMMAND}${p.id}`,
        label: t("commands.command.openRecentProject", { name: p.name }),
        group: "actions",
        keywords: ["ihorse", "project", "recent", "open", "reopen", p.name],
        icon: History,
        disabled: !ctx.project || !ctx.openRecent,
        run: () => ctx.openRecent?.(p.id),
      }),
    ),
    {
      id: "action.open-psd",
      label: t("commands.command.openPsd"),
      group: "actions",
      keywords: ["psd", "photoshop", "photopea", "open", "import", "layers"],
      icon: FolderOpen,
      disabled: !ctx.project,
      run: () => ctx.project?.openPsd(),
    },
    {
      id: "action.export-psd",
      label: t("commands.command.exportPsd"),
      group: "actions",
      keywords: ["psd", "photoshop", "photopea", "export", "save", "download", "layers"],
      icon: Save,
      disabled: !ctx.project || ctx.photoCount === 0,
      run: () => ctx.project?.savePsd(),
    },
    {
      ...fromFeature(undoFeature),
      disabled: !ctx.actions,
      run: () => ctx.actions?.undo(),
    },
    {
      ...fromFeature(redoFeature),
      disabled: !ctx.actions,
      run: () => ctx.actions?.redo(),
    },
    {
      id: "action.toggle-tools",
      label: t("commands.command.toggleTools"),
      group: "actions",
      keywords: ["tools panel", "sidebar"],
      icon: PanelLeft,
      shortcut: "Alt+T",
      run: () => togglePanel("tools"),
    },
    {
      id: "action.toggle-gallery",
      label: t("commands.command.toggleGallery"),
      group: "actions",
      keywords: ["photos", "gallery bar"],
      icon: Images,
      shortcut: "Alt+G",
      run: () => togglePanel("gallery"),
    },
    {
      id: "action.toggle-history",
      label: t("commands.command.toggleHistory"),
      group: "actions",
      // "combine" reaches it too: the New / Add / Subtract / Intersect strip
      // moved into this panel out of the Select tool, and the palette is where
      // someone who remembers the control but not where it lives will look.
      keywords: ["history panel", "review", "edits", "combine", "selection", "layers"],
      icon: History,
      shortcut: "Alt+R",
      run: () => togglePanel("review"),
    },
    {
      id: "action.copy-link",
      label: t("commands.command.copyLink"),
      group: "actions",
      keywords: [
        "copy link",
        "share",
        "url",
        "permalink",
        "deep link",
        "bookmark",
        "address",
      ],
      icon: Link2,
      run: () => void copyRouteLink(),
    },
    {
      id: "action.goto",
      label: t("commands.command.goto"),
      group: "actions",
      keywords: ["goto", "jump", "navigate", "route", "url", "hash", "address"],
      icon: Navigation,
      // Hands the palette back to you with `#/` in the search box: type the
      // rest and the jump row appears. No second dialog for what is, after
      // all, a text field the palette already has.
      keepOpen: true,
      disabled: !ctx.promptRoute,
      run: () => ctx.promptRoute?.(),
    },
    {
      id: "action.shortcuts",
      label: t("commands.command.shortcuts"),
      group: "actions",
      keywords: ["help", "hotkeys", "bindings"],
      icon: Keyboard,
      shortcut: "Alt+/",
      run: () => ui().setShowShortcutModal(true),
    },
    {
      id: "action.current-image",
      label: t("commands.command.currentImage"),
      group: "actions",
      keywords: ["diagnostics", "exif", "metadata", "dimensions", "hash"],
      icon: Activity,
      run: () => openSettingsTab("image"),
    },
  );

  return commands;
}
