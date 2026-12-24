// Settings → Shared. Every share link the signed-in person has made: what it
// is, how often it has been opened, and the three things they can do about it.
//
// WHY. `shares.listMine` sat unused since the table was made ("for a future
// My links pane"), so a link, once copied, was a thing you could never see
// again: not how many people opened it, not whether it was still out there,
// and the only way to stop it was to find the token. Chris, 09-22-2026: "do
// something cool with shared files + views … someone might wanna revoke it
// after a certain amount of shares".
//
// THREE CONTROLS, PER LINK, ALL IMMEDIATE (none is a Settings preference):
//   • LIMITS — "stop after N views" and "stop on a date". Reaching either
//     PAUSES the link; nothing is deleted, and raising the limit un-stops it.
//     The server derives that from the numbers every time (`availability` in
//     convex/shares.ts), so the pane never has to flip a flag.
//   • PAUSE / RESUME — the owner's own switch, kept as its own field so a
//     manual pause and a limit hit are told apart in the status.
//   • DELETE — what "revoke" was: link and image gone, with a confirm. The
//     confirm is `overModal`: Settings is a modal, and a plain dialog opens
//     underneath it, so Delete looked dead.
//
// ONE LIST, LIKE THE OTHER PANES. It was a stack of bordered cards, each with
// its fields always open, under three stat tiles: nothing else in Settings
// looks like that. Now it is a summary line and one list, a row per link with
// the dense-row actions every other list uses (RowAction); the limits fold
// open under their row. Chris, 09-25-2026: "doesn't match any UI".
//
// NO CHART. There was a thirty-day bar row here; with views on one or two
// days it drew a lone block at the right edge that read as a stray box, not a
// chart. The view count and "last opened" beside the thumbnail say it.
import { DecodedImage } from "@/components/ui/decoded-image";
import { useEffect, useState } from "react";
// Through lib/cloud, not convex/react: a keyless build must open this pane
// without "Could not find ConvexProviderWithAuth".
import { useCloudAuth as useConvexAuth, useCloudMutation as useMutation, useCloudQuery as useQuery } from "@/lib/cloud";
import type { FunctionReturnType } from "convex/server";
import { ImageOff, Link2, Pause, Play, Timer, Trash2 } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { NumberField } from "@/components/ui/number-field";
import { PaneHeading } from "@/components/ui/pane-heading";
import { RowAction } from "@/components/ui/row-actions";
import { RichText } from "@/components/ui/rich-text";
import { ErrorNote } from "@/components/ui/status-note";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/sonner";
import { shareUrlFor } from "@/hooks/useShare";
import { useShareTrash } from "@/hooks/useShareTrash";
import { ShareTrash } from "@/components/ShareTrash";
import { formatDate, formatNumber, t, useT, type MessageKey } from "@/lib/i18n";
import { FIELD_NUMERIC } from "@/lib/styles";
import { cn } from "@/lib/utils";

type SharedLink = FunctionReturnType<typeof api.shares.listMine>[number];
type Status = SharedLink["status"];

/** Dates a person reads are MM-DD-YYYY (house rule). */
const shortDate = (ms: number) => formatDate(ms, { month: "2-digit", day: "2-digit", year: "numeric" });

/** Coarse, like SyncPane's — "3m ago" is the reassurance. */
function openedText(at: number, now: number): string {
  const ms = Math.max(0, now - at);
  if (ms < 60_000) return t("account.shared.link.openedNow");
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 60) return t("account.shared.link.openedMinutes", { minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t("account.shared.link.openedHours", { hours });
  return t("account.shared.link.openedDays", { days: Math.floor(hours / 24) });
}

/** `<input type="date">` speaks ISO (a spec date); this turns a local ms into
 *  that, and back into the local MIDNIGHT that starts the chosen day. */
function toDateInput(ms: number | null): string {
  if (ms === null) return "";
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function fromDateInput(value: string): number | null {
  if (!value) return null;
  const [y, m, d] = value.split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d).getTime();
}

const STATUS = {
  live: { label: "account.shared.status.live", className: "border-success/20 bg-success/10 text-success" },
  paused: { label: "account.shared.status.paused", className: "border-border bg-bg-elevated text-text-muted" },
  views: { label: "account.shared.status.views", className: "border-warning/20 bg-warning/10 text-warning" },
  expired: { label: "account.shared.status.expired", className: "border-warning/20 bg-warning/10 text-warning" },
} as const satisfies Record<Status, { label: MessageKey; className: string }>;

function StatusBadge({ status }: { status: Status }) {
  const t = useT();
  const s = STATUS[status];
  return (
    <span className={cn("rounded-full border px-2 py-0.5 text-2xs font-semibold", s.className)}>
      {t(s.label)}
    </span>
  );
}

function LinkCard({ link, now }: { link: SharedLink; now: number }) {
  const t = useT();
  const setLimits = useMutation(api.shares.setLimits);
  const pause = useMutation(api.shares.pause);
  const resume = useMutation(api.shares.resume);
  const remove = useMutation(api.shares.remove);
  const moveToTrash = useMutation(api.shares.moveToTrash);
  // The `trash` Beta: Delete moves the link to the Trash below instead.
  const trashOn = useShareTrash();

  // The limits are a small draft: typing a number should not fire a mutation
  // per keystroke, and Save is what tells the person it stuck.
  const [maxViews, setMaxViews] = useState(link.maxViews === null ? "" : String(link.maxViews));
  const [expires, setExpires] = useState(toDateInput(link.expiresAt));
  useEffect(() => {
    setMaxViews(link.maxViews === null ? "" : String(link.maxViews));
    setExpires(toDateInput(link.expiresAt));
  }, [link.maxViews, link.expiresAt]);
  const draftMax = maxViews.trim() === "" ? null : Number(maxViews);
  const draftExpires = fromDateInput(expires);
  const draftValid = draftMax === null || (Number.isInteger(draftMax) && draftMax >= 1);
  const limitsDirty = draftMax !== link.maxViews || draftExpires !== link.expiresAt;

  const [busy, setBusy] = useState<"limits" | "pause" | "delete" | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  // Limits are the rarely-used control, so they fold away under the row like
  // any other list's detail, and the pane reads as a list of links.
  const [limitsOpen, setLimitsOpen] = useState(false);

  const run = async (what: NonNullable<typeof busy>, fn: () => Promise<unknown>, done?: string) => {
    setBusy(what);
    try {
      await fn();
      if (done) toast.success(done);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(null);
    }
  };

  const copy = async () => {
    const url = shareUrlFor(link.token);
    try {
      await navigator.clipboard.writeText(url);
      toast.success(t("account.shared.toast.copied"));
    } catch {
      toast.info(url);
    }
  };

  const title = link.title ?? t("account.shared.untitled");
  const paused = link.pausedAt !== null;
  const hasImage = link.imageUrl !== null;

  return (
    <li className="px-3 py-2.5">
      <div className="flex items-center gap-3">
        {/* The owner's own image, through the same signed URL the viewer
            gets. When there is none (the file is gone, or the URL failed) the
            box says so with an icon; an empty box read as a stray square. */}
        <div
          className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-bg-primary"
          title={hasImage ? undefined : t("account.shared.link.noPreview")}
        >
          {hasImage ? (
            <DecodedImage source={link.imageUrl!} alt="" loading="lazy" fallback={<span role="img" aria-label={t("account.shared.link.noPreviewHint")}><ImageOff aria-hidden className="size-4 text-text-muted" /></span>} />
          ) : (
            <ImageOff aria-hidden className="size-4 text-text-muted" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <p className="min-w-0 truncate text-xs font-semibold text-text-primary">{title}</p>
            <StatusBadge status={link.status} />
          </div>
          <p className="truncate text-2xs text-text-muted">
            <RichText
              text={
                link.maxViews === null
                  ? t("account.shared.link.views", { count: link.views, shown: formatNumber(link.views) })
                  : t("account.shared.link.viewsOfMax", {
                      shown: formatNumber(link.views),
                      max: formatNumber(link.maxViews),
                    })
              }
              tags={{
                b: (views) => <span className="font-semibold tabular-nums text-text-secondary">{views}</span>,
              }}
            />
            {link.lastViewedAt !== null && ` · ${openedText(link.lastViewedAt, now)}`}
            {link.expiresAt !== null &&
              ` · ${t(link.status === "expired" ? "account.shared.link.expired" : "account.shared.link.stops", {
                date: shortDate(link.expiresAt),
              })}`}
            {` · ${t("account.shared.link.made", { date: shortDate(link.createdAt) })}`}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <RowAction icon={Link2} label={t("account.shared.link.copy", { name: title })} onClick={() => void copy()} />
          <RowAction
            icon={paused ? Play : Pause}
            label={t(paused ? "account.shared.link.resume" : "account.shared.link.pause", { name: title })}
            disabled={busy !== null}
            onClick={() =>
              void run(
                "pause",
                () => (paused ? resume({ token: link.token }) : pause({ token: link.token })),
                t(paused ? "account.shared.toast.resumed" : "account.shared.toast.paused"),
              )
            }
          />
          <RowAction
            icon={Timer}
            label={t("account.shared.link.limits", { name: title })}
            pressed={limitsOpen}
            onClick={() => setLimitsOpen((o) => !o)}
          />
          <RowAction
            icon={Trash2}
            label={t("account.shared.link.delete", { name: title })}
            disabled={busy !== null}
            onClick={() => setConfirmDelete(true)}
          />
        </div>
      </div>

      {limitsOpen && (
        <div className="mt-2.5 space-y-1.5 border-t border-border pt-2.5">
          <div className="flex flex-wrap items-end gap-2">
            <NumberField
              label={t("account.shared.limits.views")}
              min={1}
              step={1}
              placeholder={t("account.shared.limits.none")}
              value={maxViews}
              onChange={(e) => setMaxViews(e.target.value)}
              className="max-w-[9rem]"
            />
            <label className="flex flex-1 flex-col gap-0.5">
              <span className="text-xs text-text-secondary">{t("account.shared.limits.date")}</span>
              <input
                type="date"
                className={FIELD_NUMERIC}
                value={expires}
                onChange={(e) => setExpires(e.target.value)}
              />
            </label>
            <Button
              disabled={!limitsDirty || !draftValid || busy !== null}
              onClick={() =>
                void run(
                  "limits",
                  () => setLimits({ token: link.token, maxViews: draftMax, expiresAt: draftExpires }),
                  t("account.shared.toast.limitsSaved"),
                )
              }
            >
              {t(busy === "limits" ? "account.shared.limits.saving" : "account.shared.limits.save")}
            </Button>
          </div>
          {!draftValid && <ErrorNote polite>{t("account.shared.limits.invalid")}</ErrorNote>}
          <p className="text-2xs text-text-muted">
            {t("account.shared.limits.hint")}
          </p>
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t(trashOn ? "account.shared.confirm.trashTitle" : "account.shared.confirm.deleteTitle")}
        cancelLabel={t("account.shared.confirm.cancel")}
        confirmLabel={t(trashOn ? "account.shared.confirm.trash" : "account.shared.confirm.delete")}
        confirmIcon={Trash2}
        tone="destructive"
        overModal
        onConfirm={() => {
          setConfirmDelete(false);
          if (trashOn) void run("delete", () => moveToTrash({ token: link.token }), t("account.shared.toast.trashed"));
          else void run("delete", () => remove({ token: link.token }), t("account.shared.toast.deleted"));
        }}
      >
        {t(trashOn ? "account.shared.confirm.trashBody" : "account.shared.confirm.deleteBody")}
      </ConfirmDialog>
    </li>
  );
}

export function SharedPane() {
  const t = useT();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const trashOn = useShareTrash();
  const links = useQuery(api.shares.listMine, isAuthenticated ? {} : "skip");

  // One clock for every "last opened" line, in state (ADR-020: no Date.now()
  // in render). A minute is the formatter's finest unit.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const totalViews = links?.reduce((a, l) => a + l.views, 0) ?? 0;
  const mostViewed = links?.reduce<SharedLink | null>(
    (best, l) => (best === null || l.views > best.views ? l : best),
    null,
  );

  return (
    <div className="space-y-4">
      <PaneHeading title={t("account.shared.title")}>{t("account.shared.body")}</PaneHeading>

      {!isAuthenticated ? (
        <p className="text-xs text-text-muted">
          {t(isLoading ? "account.shared.connecting" : "account.shared.signIn")}
        </p>
      ) : links === undefined ? (
        // Rows in the list's own frame while Convex answers, so the pane does
        // not jump from a spinner to a list. One announcement for the region;
        // the bars inside are decorative.
        <ul
          aria-busy="true"
          aria-label={t("account.shared.loading")}
          className="divide-y divide-border rounded-lg border border-border bg-bg-elevated"
        >
          {[0, 1, 2].map((i) => (
            <li key={i} className="space-y-2 px-3 py-3">
              <Skeleton variant="line" decorative className="w-1/2" />
              <Skeleton variant="line" decorative className="w-1/3" />
            </li>
          ))}
        </ul>
      ) : links.length === 0 ? (
        <p className="text-xs text-text-muted">
          {t("account.shared.empty")}
        </p>
      ) : (
        <>
          <p className="text-xs text-text-muted">
            {t("account.shared.total.links", { count: links.length, shown: formatNumber(links.length) })} ·{" "}
            {t("account.shared.total.views", { count: totalViews, shown: formatNumber(totalViews) })}
            {mostViewed && mostViewed.views > 0 && links.length > 1 && (
              <>
                {" · "}
                {t("account.shared.total.mostOpened", { name: mostViewed.title ?? t("account.shared.untitled") })}
              </>
            )}
          </p>
          <ul className="divide-y divide-border rounded-lg border border-border bg-bg-elevated">
            {links.map((l) => (
              <LinkCard key={l.token} link={l} now={now} />
            ))}
          </ul>
        </>
      )}

      {isAuthenticated && trashOn && <ShareTrash now={now} />}
    </div>
  );
}
