// ===== FILE: app/src/features/commandPalette/CommandPalette.tsx =====
// The command palette (Alt+,), wearing the same dialog chrome as the Settings
// and Diagnostics windows rather than the stock shadcn Command look:
//
//   ┌─ xl dialog, 80vh ────────────────────────────────┐
//   │ Command Palette                            (hdr) │
//   │ ┌────────────────────────────────────────────┐   │  ← search, always on top
//   │ │ 🔍 Search tools, settings, and actions…    │   │
//   │ └────────────────────────────────────────────┘   │
//   │ [ All | Tools | Settings | Actions ]             │  ← group tabs (Diagnostics' rail)
//   ├──────────────────────────────────────────────────┤
//   │ MOST USED                                        │  ← Win10-Start: top 10 by run count
//   │ ▢ Paint   ▢ Crop   ▢ Text   ▢ Shapes   ▢ …       │     (empty query only)
//   ├──────────────────────────────────────────────────┤
//   │ TOOLS / SETTINGS / ACTIONS                       │  ← the keystroke-search results,
//   │ … scrolls, fills the rest of the dialog …        │     filling the bottom
//   └──────────────────────────────────────────────────┘
//
// cmdk still owns fuzzy matching, keyboard nav, and listbox/option a11y — only
// the shell is ours. The dialog itself is the shared `ui/dialog` primitive, so
// focus trap + focus restore come for free (and it inherits the dark-mode
// elevation from the ELEVATION block in styles.css).
//
// Entries come from the typed registry in commands.ts. "Most used" ranks by
// `useUIStore.commandUsage` (lifetime run counts, persisted), ties broken by
// recency — a tool you reach for constantly stays put instead of being pushed
// out by whatever you happened to touch last.
import { useEffect, useMemo, useState } from "react";
import { Command as CommandIcon, LayoutGrid, Navigation } from "lucide-react";
import { useUIStore } from "@/stores/useUIStore";
import { openRecentProject, useRecentProjectsStore } from "@/lib/ihorse/recentProjects";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { usePreferences } from "@/lib/preferences";
import { shortcutLabel } from "@/lib/platform";
import { useT } from "@/lib/i18n";
import {
  navigateTo,
  parseHash,
  describeRoute,
  formatRoute,
} from "@/features/routing";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { usePaletteActionsStore } from "./paletteActions";
import {
  buildPaletteCommands,
  type PaletteCommand,
  type PaletteGroup,
} from "./commands";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { RichText } from "@/components/ui/rich-text";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { WINDOW_TITLE } from "@/lib/styles";

/** Tab filter: the three registry groups, plus an "All" that shows every one. */
type TabId = "all" | PaletteGroup;

const TABS = [
  { id: "all", label: "commands.palette.all" },
  { id: "tools", label: "commands.palette.tools" },
  { id: "settings", label: "commands.palette.settings" },
  { id: "actions", label: "commands.palette.actions" },
] as const satisfies readonly { id: TabId; label: string }[];

const GROUPS = [
  { id: "tools", heading: "commands.palette.tools" },
  { id: "settings", heading: "commands.palette.settings" },
  { id: "actions", heading: "commands.palette.actions" },
] as const satisfies readonly { id: PaletteGroup; heading: string }[];

/** Win10-Start-style tile in the Most Used grid. */
function MostUsedTile({
  cmd,
  onRun,
}: {
  cmd: PaletteCommand;
  onRun: (cmd: PaletteCommand) => void;
}) {
  const Icon = cmd.icon;
  return (
    <CommandItem
      value={`mostused ${cmd.id} ${cmd.label}`}
      keywords={cmd.keywords}
      disabled={cmd.disabled}
      onSelect={() => onRun(cmd)}
      className="flex h-auto flex-col items-center gap-1.5 rounded-lg px-2 py-3 text-center"
    >
      {Icon && <Icon className="h-5 w-5 text-text-secondary" aria-hidden="true" />}
      <span className="line-clamp-2 text-2xs leading-tight">{cmd.label}</span>
    </CommandItem>
  );
}

/** A row in the search-results list (the bottom section). */
function PaletteRow({
  cmd,
  onRun,
}: {
  cmd: PaletteCommand;
  onRun: (cmd: PaletteCommand) => void;
}) {
  const Icon = cmd.icon;
  return (
    <CommandItem
      value={`${cmd.id} ${cmd.label}`}
      keywords={cmd.keywords}
      disabled={cmd.disabled}
      onSelect={() => onRun(cmd)}
    >
      {Icon && <Icon className="text-text-muted" aria-hidden="true" />}
      {cmd.label}
      {cmd.shortcut && (
        <span className="ml-auto font-mono text-2xs tracking-wider text-text-muted">
          {shortcutLabel(cmd.shortcut)}
        </span>
      )}
    </CommandItem>
  );
}

export function CommandPalette() {
  const t = useT();
  const open = useUIStore((s) => s.showCommandPalette);
  const setOpen = useUIStore((s) => s.setShowCommandPalette);
  const recentIds = useUIStore((s) => s.recentCommands);
  const usage = useUIStore((s) => s.commandUsage);
  const pushRecentCommand = useUIStore((s) => s.pushRecentCommand);
  const photoCount = useGalleryStore((s) => s.photos.length);
  const recentProjects = useRecentProjectsStore((s) => s.list);
  const onlineFeatures = useUIStore((s) => s.onlineFeaturesEnabled);
  // Same-source prefs as AppShell — usePreferences broadcasts commits across
  // instances, so hot-toggles here update the live overlays/theme instantly.
  const [prefs, applyPrefs] = usePreferences();
  // AppShell session handlers (undo/redo), registered by useKeyboardShortcuts.
  const actions = usePaletteActionsStore((s) => s.actions);
  // Save / Open Project (.ihorse), registered by useImageSession.
  const project = usePaletteActionsStore((s) => s.project);

  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<TabId>("all");

  // Reopen fresh: clear the query and drop back to All.
  useEffect(() => {
    if (!open) {
      setQuery("");
      setTab("all");
    }
  }, [open]);

  const commands = useMemo(
    () =>
      buildPaletteCommands({
        photoCount,
        onlineFeatures,
        prefs: {
          rulers: prefs.rulers,
          grid: prefs.grid,
          theme: prefs.theme,
          set: (patch) => applyPrefs({ ...prefs, ...patch }),
        },
        actions,
        project,
        recentProjects,
        openRecent: (id) => void openRecentProject(id),
        // "Go to route…" re-arms the search field as a jump box rather than
        // opening a second dialog for a text input the palette already has.
        promptRoute: () => setQuery("#/"),
      }),
    // `t`: the names are read in the current language.
    [photoCount, onlineFeatures, prefs, applyPrefs, actions, project, recentProjects, t],
  );

  /** Typing a route into the search field (`#/settings/security`) offers a jump
   *  row. It parses against the SAME grammar a pasted link does, so what you
   *  can type here and what you can put in the address bar are the same
   *  language — and an unparseable one says so instead of silently doing
   *  nothing. */
  const gotoRoute = useMemo(() => {
    const q = query.trim();
    if (!q.startsWith("#") && !q.startsWith("/")) return null;
    const route = parseHash(q.startsWith("#") ? q : `#${q}`);
    return { query: q, route };
  }, [query]);

  /** Top 10 by lifetime run count, ties broken toward the more recently used.
   *  A brand-new user has no counts, and an empty grid would just look broken —
   *  so the tail is BACKFILLED with the registry's own order (Tools first),
   *  which is a reasonable "you'll probably want these" set. Real usage
   *  displaces the filler one command at a time as it accumulates. */
  const mostUsed = useMemo(() => {
    const runnable = commands.filter((c) => !c.disabled);
    const used = runnable
      .filter((c) => (usage[c.id] ?? 0) > 0)
      .sort((a, b) => {
        const byCount = (usage[b.id] ?? 0) - (usage[a.id] ?? 0);
        if (byCount !== 0) return byCount;
        const ra = recentIds.indexOf(a.id);
        const rb = recentIds.indexOf(b.id);
        return (ra < 0 ? Infinity : ra) - (rb < 0 ? Infinity : rb);
      });
    if (used.length >= 10) return used.slice(0, 10);
    const usedIds = new Set(used.map((c) => c.id));
    const filler = runnable.filter((c) => !usedIds.has(c.id));
    return [...used, ...filler].slice(0, 10);
  }, [commands, usage, recentIds]);

  const visibleGroups = tab === "all" ? GROUPS : GROUPS.filter((g) => g.id === tab);
  const showMostUsed = query === "" && tab === "all" && mostUsed.length > 0;

  const runCommand = (cmd: PaletteCommand) => {
    pushRecentCommand(cmd.id); // also increments the usage count
    if (!cmd.keepOpen) setOpen(false); // close first — run() may open a dialog
    cmd.run();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => setOpen(o)}>
      <DialogContent
        size="xl"
        aria-describedby={undefined}
        className="flex h-[80vh] flex-col overflow-hidden p-0"
      >
        <Command
          // The dialog owns the frame; the Command root is just a layout box.
          className="flex min-h-0 flex-1 flex-col bg-transparent"
          // Keep every command mounted so the tab filter (not cmdk) decides
          // visibility when the query is empty; cmdk filters once you type.
          shouldFilter
        >
          {/* ── Header block: title + search + tabs, sharing one bottom border
              (same construction as the Diagnostics window). Generous Win11-
              Start-ish padding — this is the part you look at first. ── */}
          <div className="border-b border-border">
            <DialogHeader className="border-b-0 px-5 py-3">
              <DialogTitle className={WINDOW_TITLE}>
                <CommandIcon className="h-4 w-4" />
                {t("commands.palette.title")}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-3 px-5 pb-4">
              {/* Search — the full-width bar the whole dialog hangs off. */}
              {/* `.palette-search` (styles.css) makes the WRAPPER the visual
                  field: it takes the focus ring on :focus-within and silences
                  the inner input's own. That rule has to live in styles.css —
                  the global `input:focus-visible { outline: … }` is unlayered,
                  so it beats any Tailwind focus utility no matter the
                  specificity, and we'd get a ring drawn inside the border. */}
              <CommandInput
                autoFocus
                value={query}
                onValueChange={setQuery}
                placeholder={t("commands.palette.placeholder")}
                aria-label={t("commands.palette.search")}
                wrapperClassName="palette-search h-11 rounded-lg border border-border bg-bg-tertiary px-3 transition-colors"
                className="h-11 text-sm"
              />

              {/* Group tabs — the Diagnostics window's segmented rail, stretched
                  edge to edge so it lines up with the search field above it
                  (each tab takes an equal quarter via flex-1). */}
              <SegmentedTabs
                label={t("commands.palette.groups")}
                tabs={TABS.map(({ id, label }) => ({ id, label: t(label) }))}
                value={tab}
                onChange={setTab}
                fill
              />
            </div>
          </div>

          {/* ── Body: Most Used on top (empty query only), then the
              keystroke-search results filling the rest of the dialog. ── */}
          <CommandList className="max-h-none flex-1 px-2 py-2">
            <CommandEmpty>{t("commands.palette.empty")}</CommandEmpty>

            {/* Route jump — shown the moment the query looks like a route, so
                `#/settings/security` typed here goes exactly where the same
                text in the address bar would. `forceMount` because cmdk's
                fuzzy filter would never match a raw fragment against a label. */}
            {gotoRoute && (
              <CommandGroup heading={t("commands.palette.goTo")}>
                <CommandItem
                  forceMount
                  value={`goto ${gotoRoute.query}`}
                  disabled={!gotoRoute.route}
                  onSelect={() => {
                    if (!gotoRoute.route) return;
                    setOpen(false);
                    navigateTo(gotoRoute.route);
                  }}
                >
                  <Navigation className="text-text-muted" aria-hidden="true" />
                  {gotoRoute.route ? (
                    <>
                      {describeRoute(gotoRoute.route)}
                      <span className="ml-auto font-mono text-2xs text-text-muted">
                        {formatRoute(gotoRoute.route)}
                      </span>
                    </>
                  ) : (
                    <span className="text-text-muted">
                      <RichText
                        text={t("commands.palette.noRoute", { tool: "#/tool/paint/blur", pane: "#/settings/security" })}
                        tags={{ code: (route) => <span className="font-mono">{route}</span> }}
                      />
                    </span>
                  )}
                </CommandItem>
              </CommandGroup>
            )}

            {showMostUsed && (
              <>
                <div className="flex items-center gap-1.5 px-2 pb-1.5 pt-1 font-mono text-2xs uppercase tracking-wider text-text-muted">
                  <LayoutGrid className="h-3 w-3" />
                  {t("commands.palette.mostUsed")}
                </div>
                {/* Not a CommandGroup: the tiles lay out as a grid, and cmdk's
                    group wrapper assumes a vertical list. */}
                <div className="grid grid-cols-5 gap-1 px-1 pb-3">
                  {mostUsed.map((cmd) => (
                    <MostUsedTile
                      key={`most-${cmd.id}`}
                      cmd={cmd}
                      onRun={runCommand}
                    />
                  ))}
                </div>
                <div className="mx-2 mb-2 border-t border-border" />
              </>
            )}

            {visibleGroups.map(({ id, heading }) => (
              <CommandGroup key={id} heading={t(heading)}>
                {commands
                  .filter((c) => c.group === id)
                  .map((cmd) => (
                    <PaletteRow key={cmd.id} cmd={cmd} onRun={runCommand} />
                  ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
