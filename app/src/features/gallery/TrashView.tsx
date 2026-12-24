import * as React from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { QuotaGauge } from "@/components/ui/quota-gauge";
import { removesIn } from "@/lib/trash";
import { useT } from "@/lib/i18n";
import { formatStorage, type QuotaFigures } from "@/lib/quota";

export interface TrashItem {
  id: string;
  name: string;
  thumbnailUrl?: string;
  bytes: number;
  deletedAt: number;
}

/**
 * The Trash view (UI Night 6 §3).
 *
 *   • the quota gauge at the top — trash counts toward it, so the view that
 *     frees space shows the space;
 *   • each item: thumbnail, name, "Removes in 5 days", Restore, Delete now;
 *   • Empty trash at the top, behind a ConfirmDialog (Night 5).
 *
 * Free and paid are the same view; only the window differs (lib/trash.ts).
 *
 * WIRED for share links (Night 11-03, ADR-101): components/ShareTrash.tsx
 * feeds it from `convex/trash.ts`, behind the `trash` Beta. The callbacks stay
 * optional so the view still renders against fixtures.
 */
export function TrashView({
  items,
  paid,
  now,
  quota,
  signedIn,
  onRestore,
  onDeleteNow,
  onEmpty,
  overModal,
}: {
  items: readonly TrashItem[];
  paid: boolean;
  /** Injected so the relative times are testable. */
  now: number;
  quota: QuotaFigures;
  signedIn: boolean;
  onRestore?: (id: string) => void;
  onDeleteNow?: (id: string) => void;
  onEmpty?: () => void;
  /** Rendered inside a modal (Settings): the Empty trash confirm must open
   *  above it, or it opens behind and the button seems to do nothing. */
  overModal?: boolean;
}) {
  const t = useT();
  const [confirmEmpty, setConfirmEmpty] = React.useState(false);
  const total = items.reduce((n, i) => n + i.bytes, 0);

  return (
    <section aria-labelledby="trash-heading" className="space-y-4">
      <QuotaGauge figures={quota} signedIn={signedIn} />

      <div className="flex items-center justify-between gap-2">
        <h2 id="trash-heading" className="text-sm font-semibold text-theme-foreground">
          {t("account.trash.title")}
        </h2>
        <Button

          size="default"
          disabled={items.length === 0 || !onEmpty}
          onClick={() => setConfirmEmpty(true)}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          {t("account.trash.empty")}
        </Button>
      </div>

      {items.length === 0 ? (
        <p className="text-xs text-theme-muted-foreground">{t("account.trash.none")}</p>
      ) : (
        <ul className="space-y-2" aria-label={t("account.trash.list")}>
          {items.map((it) => (
            <li
              key={it.id}
              data-trash-item={it.id}
              className="flex items-center gap-3 rounded-md border border-border p-2"
            >
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-sm bg-bg-tertiary">
                {it.thumbnailUrl && (
                  <img src={it.thumbnailUrl} alt="" className="h-full w-full object-cover" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs text-theme-foreground">{it.name}</p>
                <p className="text-2xs text-theme-muted-foreground">
                  {removesIn(it.deletedAt, paid, now)} · {formatStorage(it.bytes)}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button

                  size="default"
                  disabled={!onRestore}
                  onClick={() => onRestore?.(it.id)}
                  aria-label={t("account.trash.restoreItem", { name: it.name })}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("account.trash.restore")}
                </Button>
                <Button

                  size="default"
                  disabled={!onDeleteNow}
                  onClick={() => onDeleteNow?.(it.id)}
                  aria-label={t("account.trash.deleteItem", { name: it.name })}
                >
                  {t("account.trash.delete")}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={confirmEmpty}
        onOpenChange={setConfirmEmpty}
        title={t("account.trash.confirm.title")}
        tone="destructive"
        confirmLabel={t("account.trash.empty")}
        overModal={overModal}
        onConfirm={() => {
          onEmpty?.();
          setConfirmEmpty(false);
        }}
      >
        {t("account.trash.confirm.body", { count: items.length, size: formatStorage(total) })}
      </ConfirmDialog>
    </section>
  );
}
