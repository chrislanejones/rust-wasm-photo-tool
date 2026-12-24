// Gear button + Settings modal (GNOME-style: a category rail on the left, the
// selected pane on the right). General (app preferences), Plan & Billing (Stripe
// tier/subscription), and an admin-only Super User tab. Drop it anywhere (e.g.
// the TopBar).
import { useState, useEffect, useRef, useId } from "react";
// Through lib/cloud, not convex/react: a keyless build must render this.
import { useCloudAction as useAction, useCloudAuth, useCloudQuery as useQuery, useCloudMutation as useMutation } from "@/lib/cloud";
import { toast } from "sonner";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { WINDOW_TITLE } from "@/lib/styles";
import {
  Settings,
  SlidersHorizontal,
  Palette,
  Package,
  Cloud,
  CreditCard,
  Gauge,
  Shield,
  ShieldCheck,
  Layers,
  RefreshCw,
  Share2,
  Beaker,
  Puzzle,
  Check,
  ExternalLink,
 Flag, Image as ImageIcon } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { SuperUserPane, type SuperUserControls } from "@/components/SuperUserPane";
import { GeneralPane, type GeneralControls } from "@/components/GeneralPane";
import { LayersCanvasPane } from "@/components/LayersCanvasPane";
import { AppearancePane } from "@/components/AppearancePane";
import { SecurityPane } from "@/components/SecurityPane";
import { SyncPane } from "@/components/SyncPane";
import { SharedPane } from "@/components/SharedPane";
import { ConnectionsPane } from "@/components/ConnectionsPane";
import { useMcpPreview } from "@/hooks/useMcpPreview";
import { BetaPane } from "@/components/BetaPane";
import { FeatureFlagsPanel } from "@/components/FeatureFlagsPanel";
import type { ImageMeta } from "@/components/ImageMetaPanel";
import { CurrentImagePane } from "@/components/CurrentImagePane";
import { ExportPane, type OpenRasterControls } from "@/components/ExportPane";
import { LookHost } from "@/features/look/LookHost";
import { TransferHost } from "@/features/transfer/TransferHost";
import { StoragePane } from "@/components/StoragePane";
import { PluginsPane } from "@/components/PluginsPane";
import { AIUsagePane } from "@/components/AIUsagePane";
import { UserMenu } from "@/components/UserMenu";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PAID_SIGNUP_ENABLED } from "@/lib/billing";
import { RichText } from "@/components/ui/rich-text";
import { Spinner } from "@/components/ui/spinner";
import { Skeleton } from "@/components/ui/skeleton";
import { useDelayedFlag } from "@/hooks/usePhotoSwitching";
import { cn } from "@/lib/utils";
import {
  DEFAULT_PREFERENCES,
  serializePreferences,
  type Preferences,
} from "@/lib/preferences";
import { useUIStore } from "@/stores/useUIStore";
import { t as tNow, useT } from "@/lib/i18n";
import { LOCALE_NAMES } from "../../../shared/i18n/locales";
import { SECTION_NAMES, useReviewLayoutStore } from "@/features/canvas/reviewLayout";

const PRO_FEATURES = [
  "settings.billing.pro.aiTools",
  "settings.billing.pro.images",
  "settings.billing.pro.layers",
  "settings.billing.pro.storage",
  "settings.billing.pro.shareLinks",
] as const;

export type SettingsTab =
  | "general"
  | "canvas"
  | "appearance"
  | "security"
  | "sync"
  | "shared"
  | "export"
  | "plugins"
  | "connections"
  | "beta"
  | "flags"
  | "image"
  | "storage"
  | "billing"
  | "aiusage"
  | "superuser";

/** Human-readable summary of what changed, for the Apply toast. */
function describeChanges(prev: Preferences, next: Preferences): string[] {
  const out: string[] = [];
  if (prev.language !== next.language)
    out.push(
      tNow("settings.changes.language", {
        language: next.language === "auto" ? tNow("settings.general.language.auto") : LOCALE_NAMES[next.language],
      }),
    );
  if (prev.maxHistory !== next.maxHistory)
    out.push(tNow("settings.changes.history", { steps: next.maxHistory }));
  if (prev.idleTimeoutMin !== next.idleTimeoutMin)
    out.push(
      next.idleTimeoutMin === 0
        ? tNow("settings.changes.idle.never")
        : tNow("settings.changes.idle.minutes", { minutes: next.idleTimeoutMin }),
    );
  if (prev.theme !== next.theme) out.push(tNow(`settings.changes.theme.${next.theme}`));
  if (prev.rulers !== next.rulers)
    out.push(next.rulers ? tNow("settings.changes.rulers.on") : tNow("settings.changes.rulers.off"));
  if (prev.grid !== next.grid)
    out.push(next.grid ? tNow("settings.changes.grid.on") : tNow("settings.changes.grid.off"));
  if (prev.gridKind !== next.gridKind)
    out.push(tNow(`settings.changes.gridLayout.${next.gridKind}`));
  if (prev.reduceMotion !== next.reduceMotion)
    out.push(next.reduceMotion ? tNow("settings.changes.motion.reduced") : tNow("settings.changes.motion.full"));
  if (prev.canvasArtboard !== next.canvasArtboard)
    out.push(next.canvasArtboard ? tNow("settings.changes.import.canvas") : tNow("settings.changes.import.photo"));
  if (prev.canvasPadding !== next.canvasPadding)
    out.push(tNow("settings.changes.canvasBorder", { px: next.canvasPadding }));
  if (prev.canvasBgColor !== next.canvasBgColor)
    out.push(
      next.canvasBgColor === "transparent"
        ? tNow("settings.changes.backing.transparent")
        : tNow("settings.changes.backing.solid", { hex: next.canvasBgColor }),
    );
  if (prev.reviewSections.join() !== next.reviewSections.join())
    out.push(
      next.reviewSections.length
        ? tNow("settings.changes.review", { sections: next.reviewSections.map((k) => SECTION_NAMES[k]).join(", ") })
        : tNow("settings.changes.review.none"),
    );
  return out;
}

interface Props {
  /** App-wide preferences for the General tab. */
  general: GeneralControls;
  /** When set (admin only), adds a gated "Super User" tab with the tier
   *  override. Omit / null for everyone else. */
  superUser?: SuperUserControls | null;
  /** Live-tool access for the Import / Export (.ora) tab. */
  openRaster: OpenRasterControls;
  /** Settings › Current Image: what the Alt+Delete window used to show. */
  imageMeta?: ImageMeta;
  /** The cog sits inside a group pill (both bars do this now), so it must be
   *  transparent at rest and let the pill's fill through rather than carrying
   *  its own. See `IconButton`'s `standalone`. */
  grouped?: boolean;
  /** The top bar has folded its user button in here (below 1040 px with both
   *  panels docked); the dialog's footer holds the account, and the cog's
   *  tooltip says so. */
  holdsAccount?: boolean;
}

export function SubscriptionButton({
  general,
  superUser,
  openRaster,
  imageMeta,
  grouped = false,
  holdsAccount = false,
}: Props) {
  const t = useT();
  // Open state + active pane live in useUIStore, not here. The URL mirrors the
  // current view (`#/settings/security`), so which pane is showing has to be
  // READABLE from outside this component — and every caller (Alt+S, the
  // palette, a deep link) now goes through the same store actions instead of
  // the old one-shot request + grandfathered `image-horse:open-settings`
  // CustomEvent, both of which are gone.
  const tabId = useId();
  const panelId = `${tabId}-panel`;
  const open = useUIStore((s) => s.settingsOpen);
  const storedTab = useUIStore((s) => s.settingsTab);
  const openSettings = useUIStore((s) => s.openSettings);
  const closeSettings = useUIStore((s) => s.closeSettings);
  const setTab = useUIStore((s) => s.setSettingsTab);
  // Settings → Security shows the New dialog's online-features switch a second
  // time. Same store field, so the two mirror by construction; `aiComposerOpen`
  // carries that dialog's "locked mid-prompt" state across to this copy.
  const onlineFeatures = useUIStore((s) => s.onlineFeaturesEnabled);
  const setOnlineFeatures = useUIStore((s) => s.setOnlineFeaturesEnabled);
  const aiComposerOpen = useUIStore((s) => s.aiComposerOpen);

  // Labels are the dictionary's `settings.tab.<id>`, which the route table
  // (features/routing) reads too — one source, so the pane the URL names and
  // the tab the rail shows can't drift apart. Icons and the super-user gate
  // stay local.
  const mcpPreview = useMcpPreview();
  const TAB_ICONS: Record<SettingsTab, typeof SlidersHorizontal> = {
    general: SlidersHorizontal,
    appearance: Palette,
    canvas: Layers,
    security: Shield,
    sync: RefreshCw,
    shared: Share2,
    export: Package,
    plugins: Puzzle,
    connections: Share2,
    beta: Beaker,
    flags: Flag,
    image: ImageIcon,
    storage: Cloud,
    billing: CreditCard,
    aiusage: Gauge,
    superuser: ShieldCheck,
  };
  const TAB_ORDER: SettingsTab[] = [
    "general",
    "appearance",
    "canvas",
    "security",
    "sync",
    "shared",
    ...(mcpPreview ? (["connections"] as SettingsTab[]) : []),
    "export",
    "plugins",
    "storage",
    "billing",
    "aiusage",
    "beta",
    "flags",
    "image",
    ...(superUser ? (["superuser"] as SettingsTab[]) : []),
  ];
  // A category can disappear while Settings is open. Keep the selected pane,
  // its label and the rail's Tab stop on an available category.
  const tab = TAB_ORDER.includes(storedTab) ? storedTab : "general";
  const tabs: { id: SettingsTab; label: string; icon: typeof SlidersHorizontal }[] =
    TAB_ORDER.map((id) => ({
      id,
      label: t(`settings.tab.${id}`),
      icon: TAB_ICONS[id],
    }));

  // Draft prefs the General pane edits; committed by the footer's Apply.
  const [draft, setDraft] = useState<Preferences>(general.current);
  useEffect(() => {
    if (open) setDraft(general.current); // re-sync on open / after a commit
  }, [open, general.current]);
  const settingsDirty =
    serializePreferences(draft) !== serializePreferences(general.current);
  const atDefaults =
    serializePreferences(draft) === serializePreferences(DEFAULT_PREFERENCES);
  const handleApplySettings = () => {
    const newReview = draft.reviewSections.join() !== general.current.reviewSections.join();
    general.onApply(draft);
    // A new default shows at once, over whatever was open (reviewLayout.ts).
    if (newReview) useReviewLayoutStore.getState().reset();
    // After the commit, through the live `t`: a new language is already the
    // one the toast speaks.
    const changes = describeChanges(general.current, draft);
    toast.success(
      tNow("settings.applied"),
      changes.length ? { description: changes.join(" · ") } : undefined,
    );
  };

  // Super User: footer "Apply" grants the REAL Convex tier (admin-gated) so AI
  // can be tested. "Restore Settings" / preference restore both confirm first.
  const setMyTier = useMutation(api.users.setMyTier);
  const [granting, setGranting] = useState(false);
  const [restoreConfirmOpen, setRestoreConfirmOpen] = useState(false);
  // Mirrors `restoreConfirmOpen` for Settings' onEscapeKeyDown, which must
  // know about the confirm at the moment of the keypress (see below). It lags
  // by one commit on purpose: if the confirm closes itself on the same press,
  // Settings still sees "open" and does not close too.
  const restoreConfirmOpenRef = useRef(false);
  useEffect(() => {
    restoreConfirmOpenRef.current = restoreConfirmOpen;
  }, [restoreConfirmOpen]);

  const handleApplyTier = async () => {
    if (!superUser) return;
    setGranting(true);
    const grant = superUser.mode === "paid" ? "pro" : "free";
    try {
      await setMyTier({ tier: grant });
      toast.success(
        `Your account is now ${grant} — AI ${grant === "pro" ? "unlocked" : "locked"}.`,
      );
    } catch (e) {
      toast.error(
        e instanceof Error && /authenticated|authorized/i.test(e.message)
          ? "Sign in as the admin account first, then Apply."
          : e instanceof Error
            ? e.message
            : "Couldn't apply tier.",
      );
    } finally {
      setGranting(false);
    }
  };

  const handleRestore = () => {
    if (tab === "superuser") superUser?.onReset();
    else setDraft(DEFAULT_PREFERENCES);
    setRestoreConfirmOpen(false);
  };

  const [busy, setBusy] = useState<"checkout" | "portal" | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const { isLoading: authLoading, isAuthenticated } = useCloudAuth();
  const me = useQuery(api.users.me, {});
  // While auth connects, `me` can read null for a signed-in user, which would
  // flash "Sign in to view…" before the plan arrives. Signed out, there is
  // nothing to wait for: a keyless build's query never answers (lib/cloud),
  // and waiting on it kept this pane loading for good.
  const planLoading = authLoading || (isAuthenticated && me === undefined);
  const sub = useQuery(api.subscriptions.getByUser, {});
  const checkout = useAction(api.stripe.createCheckoutSession);
  const portal = useAction(api.stripe.createPortalSession);

  const tier = me?.tier ?? null;
  const isPaid = tier === "pro" || tier === "team";

  const redirect = async (which: "checkout" | "portal") => {
    setErr(null);
    setBusy(which);
    try {
      const fn = which === "checkout" ? checkout : portal;
      const { url } = await fn({ origin: window.location.origin });
      window.location.href = url;
    } catch (e) {
      setBusy(null);
      setErr(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <>
      {/* Copy look / Paste look: hosted here because this is the one place
          that has the live engine in both layouts (features/look/LookHost). */}
      <LookHost {...openRaster} />
      {/* Transfer's Inbox (features/transfer, ADR-102): the same funnel the
          gallery's import uses, registered for "Add to gallery". */}
      <TransferHost onAddPhotos={openRaster.onAddPhotos} />
      <IconButton
        icon={Settings}
        label={t("settings.title")}
        title={holdsAccount ? t("settings.titleWithAccount") : t("settings.title")}
        standalone={!grouped}
        onClick={() => openSettings(tab)}
      />

      <Dialog open={open} onOpenChange={(o) => !o && closeSettings()}>
        <DialogContent
          size="xl"
          aria-describedby={undefined}
          className="z-[var(--z-modal)] flex h-[80vh] flex-col"
          overlayClassName="z-[var(--z-modal)]"
          onEscapeKeyDown={(e) => {
            // Route Escape explicitly while the confirm is open: it closes the
            // CONFIRM and Settings stays. Being in Radix's layer stack was not
            // enough on its own — e2e/settings-restore-confirm.spec.ts pressed a
            // real Escape and the confirm stayed open (QC F1, #234).
            if (restoreConfirmOpenRef.current) {
              e.preventDefault();
              setRestoreConfirmOpen(false);
            }
          }}
        >
          <DialogHeader className="px-4 py-2.5">
            <DialogTitle className={WINDOW_TITLE}>
              <Settings className="h-4 w-4" />
              {t("settings.title")}
            </DialogTitle>
          </DialogHeader>

          <div className="flex min-h-0 flex-1">
          {/* GNOME-style category rail (left) */}
          <SegmentedTabs
            tabs={tabs} value={tab} onChange={setTab} label={t("settings.sections")}
            orientation="vertical" idPrefix={tabId} panelId={panelId}
            className="w-48 shrink-0 overflow-y-auto border-r border-border bg-bg-tertiary/30 p-2"
          />

          {/* Selected pane (right) */}
          <div role="tabpanel" id={panelId} aria-labelledby={`${tabId}-${tab}`} tabIndex={0} className="flex-1 overflow-y-auto p-5">
            {tab === "general" ? (
              <GeneralPane
                value={draft}
                onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
              />
            ) : tab === "canvas" ? (
              <LayersCanvasPane
                value={draft}
                onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
              />
            ) : tab === "appearance" ? (
              <AppearancePane
                value={draft.theme}
                onChange={(theme) => setDraft((d) => ({ ...d, theme }))}
                reduceMotion={draft.reduceMotion}
                onReduceMotionChange={(reduceMotion) =>
                  setDraft((d) => ({ ...d, reduceMotion }))
                }
              />
            ) : tab === "security" ? (
              <SecurityPane
                value={draft.exifKeep}
                onChange={(exifKeep) => setDraft((d) => ({ ...d, exifKeep }))}
                stripMode={draft.exifStripMode}
                onStripModeChange={(exifStripMode) =>
                  setDraft((d) => ({ ...d, exifStripMode }))
                }
                onlineFeatures={onlineFeatures}
                onOnlineFeaturesChange={setOnlineFeatures}
                onlineFeaturesLocked={aiComposerOpen}
              />
            ) : tab === "sync" ? (
              /* Every control here commits immediately (lib/sync), so the
                 footer's Restore / Apply do not show for this pane. */
              <SyncPane />
            ) : tab === "shared" ? (
              /* Per-link actions commit as pressed (see SharedPane), so the
                 footer's Restore / Apply do not show for this pane either. */
              <SharedPane />
            ) : tab === "export" ? (
              <ExportPane {...openRaster} />
            ) : tab === "plugins" ? (
              /* Switches commit as pressed (see PluginsPane), so no Apply. */
              <PluginsPane />
            ) : tab === "storage" ? (
              <StoragePane isPaid={isPaid} tier={tier} planLoading={planLoading} />
            ) : tab === "aiusage" ? (
              <AIUsagePane />
            ) : tab === "image" ? (
              <CurrentImagePane active={open && tab === "image"} imageMeta={imageMeta} />
            ) : tab === "flags" ? (
              /* Moved here from the Diagnostics window (10-14-2026). */
              <FeatureFlagsPanel active={open && tab === "flags"} />
            ) : tab === "connections" ? (
              <ConnectionsPane />
            ) : tab === "beta" ? (
              /* Switches commit as pressed (see BetaPane), so no Apply. */
              <BetaPane />
            ) : tab === "superuser" && superUser ? (
              <SuperUserPane {...superUser} />
            ) : (
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-text-primary">
                  {t("settings.tab.billing")}
                </h3>
                {planLoading ? (
                  <PlanSkeleton />
                ) : !isAuthenticated || me == null ? (
                  <p className="text-xs text-text-muted">
                    {t("settings.billing.signIn")}
                  </p>
                ) : (
                  <>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-text-muted">{t("settings.billing.current")}</span>
                      <span className="rounded-full bg-bg-tertiary px-2 py-0.5 font-semibold capitalize">
                        {tier}
                      </span>
                    </div>

                    <div className="rounded-lg border border-violet-500/40 bg-violet-500/5 p-4">
                      <div className="flex items-baseline justify-between">
                        <span className="text-sm font-semibold">Pro</span>
                        <span className="text-2xl font-semibold">
                          <RichText
                            text={t("settings.billing.price")}
                            tags={{ unit: (s) => <span className="text-xs font-normal text-text-muted">{s}</span> }}
                          />
                        </span>
                      </div>
                      <ul className="mt-3 space-y-1.5">
                        {PRO_FEATURES.map((f) => (
                          <li
                            key={f}
                            className="flex items-start gap-2 text-2xs text-text-secondary"
                          >
                            <Check className="mt-0.5 h-3 w-3 shrink-0 text-violet-400" />
                            {t(f)}
                          </li>
                        ))}
                      </ul>

                      {isPaid ? (
                        <Button
                          onClick={() => redirect("portal")}
                          disabled={busy !== null}
                          className="mt-4 w-full"
                        >
                          {busy === "portal" ? (
                            <Spinner size={14} />
                          ) : (
                            <ExternalLink className="h-3.5 w-3.5" />
                          )}
                          {t("settings.billing.manage")}
                        </Button>
                      ) : PAID_SIGNUP_ENABLED ? (
                        <Button
                          onClick={() => redirect("checkout")}
                          disabled={busy !== null}
                          className="mt-4 w-full"
                        >
                          {busy === "checkout" && (
                            <Spinner size={14} />
                          )}
                          {t("settings.billing.upgrade")}
                        </Button>
                      ) : (
                        /* Signup is off (lib/billing.ts). A plain note, not a
                           disabled "Upgrade to Pro" button: a greyed-out
                           button invites hovering for a tooltip that explains
                           nothing, and reads as something broken rather than
                           something not open yet. The features above still
                           list what Pro will include. */
                        <p className="mt-4 rounded-md bg-bg-tertiary px-3 py-2 text-center text-2xs text-theme-muted-foreground">
                          {t("settings.billing.signupOff")}
                        </p>
                      )}
                    </div>

                    {sub?.cancelAtPeriodEnd && (
                      <p className="text-2xs text-amber-400">
                        {t("settings.billing.cancels")}
                      </p>
                    )}
                    {err && (
                      <p role="alert" className="text-2xs leading-relaxed text-red-400">{err}</p>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>

          <DialogFooter className="block border-t border-border px-4 py-2.5">
            <div className="flex items-center justify-between gap-2">
              {(tab === "general" ||
                tab === "canvas" ||
                tab === "appearance" ||
                tab === "security" ||
                tab === "superuser") && (
                <div className="flex items-center gap-2">
                  <Button
                    size="large"
                    onClick={() => setRestoreConfirmOpen(true)}
                    disabled={
                      tab === "superuser" ? !superUser?.overridden : atDefaults
                    }
                  >
                    {t("settings.restore.open")}
                  </Button>
                  {tab === "superuser" ? (
                    <Button
                      size="large"
                      onClick={handleApplyTier}
                      disabled={granting}
                    >
                      {granting
                        ? "Applying…"
                        : `Apply ${superUser?.mode === "paid" ? "Paid" : "Free"}`}
                    </Button>
                  ) : (
                    <Button
                      size="large"
                      onClick={handleApplySettings}
                      disabled={!settingsDirty}
                    >
                      {t("settings.apply")}
                    </Button>
                  )}
                </div>
              )}
              {/* Sign in / your avatar, on the FAR RIGHT (Chris, 10-05-2026).
                  It sat on the left as a bare person glyph and was missed;
                  `ml-auto` keeps it right on the tabs with no Restore/Apply. */}
              <div className="ml-auto">
                <UserMenu labeled />
              </div>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Restore confirmation, on ConfirmDialog.
          It used to be hand-built — a portaled div with a dialog role — and
          that one choice broke four things at once, all measured in a browser
          (Night 5, 09-26-2026) with a real Escape keypress:
            - Escape closed SETTINGS, not this: a raw div is not in Radix's
              layer stack, so Settings was still the topmost layer, and the
              confirm was left orphaned over the editor;
            - no focus trap, so Settings' trap stayed armed and pulled focus
              straight back out of the confirm;
            - no Escape handler of its own;
            - its description was text-muted, 3.65:1 on light.
          ConfirmDialog is a Radix Dialog, so it joins the layer stack on top of
          Settings and Escape reaches it first. `overModal` lifts it to
          --z-over-modal (70) above Settings' --z-modal (60). */}
      <ConfirmDialog
        open={restoreConfirmOpen}
        onOpenChange={setRestoreConfirmOpen}
        title={t("settings.restore.title")}
        cancelLabel={t("settings.cancel")}
        confirmLabel={t("settings.restore.confirm")}
        onConfirm={handleRestore}
        overModal
      >
        {tab === "superuser"
          ? "This clears the Super User tier override and returns to your real account tier."
          : t("settings.restore.body")}
      </ConfirmDialog>
    </>
  );
}

/** The loaded pane's shape: the Current plan row, then the Pro card (name and
 *  price, the feature list, the action at the foot), so the plan arriving does
 *  not move anything. This replaced a small inline skeleton that was only a
 *  line or two tall; the spinner after it said "working" for what is a read.
 *  The box is reserved at once; the gray bars wait out the 300 ms grace. One
 *  announcement for the region; the bars are decorative. */
function PlanSkeleton() {
  const t = useT();
  const shown = useDelayedFlag(true);
  return (
    <div
      role="status"
      aria-busy="true"
      data-testid="plan-skeleton"
      data-shown={shown || undefined}
      className={cn("space-y-4", !shown && "[&>*]:invisible")}
    >
      <span className="sr-only">{t("settings.billing.loading")}</span>
      <div className="flex items-center justify-between text-xs">
        <Skeleton decorative variant="line" className="w-20" />
        <Skeleton decorative variant="block" className="h-5 w-14 rounded-full" />
      </div>
      <div className="rounded-lg border border-border p-4">
        <div className="flex items-baseline justify-between">
          <Skeleton decorative variant="line" className="w-10 text-sm" />
          <Skeleton decorative variant="line" className="w-16 text-2xl" />
        </div>
        <div className="mt-3 space-y-1.5">
          {PRO_FEATURES.map((f) => (
            <Skeleton key={f} decorative variant="line" className="w-3/4 text-2xs" />
          ))}
        </div>
        <Skeleton decorative variant="block" className="mt-4 h-8 w-full rounded-lg" />
      </div>
    </div>
  );
}
