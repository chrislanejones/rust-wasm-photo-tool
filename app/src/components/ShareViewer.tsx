import { useEffect, useRef, useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { Download, Link2, Pencil } from "lucide-react";
import { DecodedImage } from "@/components/ui/decoded-image";
import { useDelayedFlag } from "@/hooks/usePhotoSwitching";
import { Spinner } from "@/components/ui/spinner";
import { api } from "../../../convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";
import { Toaster, toast } from "@/components/ui/sonner";
import { useT } from "@/lib/i18n";
import { revokeObjectUrlLater } from "@/lib/revokeObjectUrlLater";

const horseLogo = "/Image-Horse-Logo.svg";

/** US date, `MM-DD-YYYY`. Pinned to `en-US` on purpose: a bare
 *  `toLocaleDateString()` follows the VISITOR's locale, so the same share link
 *  read as 16/09/2026 in London and 2026/9/16 in Tokyo. Share pages are public,
 *  so the visitor is usually not the person who made the link. */
const shareDate = new Intl.DateTimeFormat("en-US", {
  month: "2-digit",
  day: "2-digit",
  year: "numeric",
});
const formatShareDate = (ms: number) => shareDate.format(new Date(ms)).replace(/\//g, "-");

/** Public, read-only viewer for a `?v=<token>` share link. Renders the flattened
 *  snapshot with download / copy-link / open-editor actions. Works for anonymous
 *  visitors — `shares.get` and `shares.recordView` are public Convex functions. */
export function ShareViewer({ token }: { token: string }) {
  const t = useT();
  const share = useQuery(api.shares.get, { token });
  const recordView = useMutation(api.shares.recordView);
  const counted = useRef(false);
  const querySkeleton = useDelayedFlag(share === undefined);
  const [loadingShown, setLoadingShown] = useState(false);
  useEffect(() => { if (querySkeleton) setLoadingShown(true); }, [querySkeleton]);

  // Count a view once per open (best-effort; ignore failures). Not for a
  // stopped link: the server would refuse it anyway, and a paused link that
  // still counted openings would make "Paused" a lie in Settings › Shared.
  useEffect(() => {
    if (share && share.status === "live" && !counted.current) {
      counted.current = true;
      recordView({ token }).catch(() => {});
    }
  }, [share, token, recordView]);

  const editorUrl = `${window.location.origin}${window.location.pathname}`;

  return (
    <div className="flex min-h-screen flex-col items-center bg-bg-primary text-text-primary">
      <Toaster />
      <header className="flex w-full flex-col items-center pt-8 pb-4">
        <a href={editorUrl} className="flex flex-col items-center">
          <img
            src={horseLogo}
            alt="Image Horse"
            className="w-20 h-20 mb-2 drop-shadow-lg"
          />
          <h1 className="text-lg font-bold tracking-wide">Image Horse</h1>
        </a>
        <p className="text-xs text-text-muted mt-1">{t("files.share.heading")}</p>
      </header>

      <main className="flex w-full max-w-3xl flex-1 flex-col items-center px-4 pb-10">
        {share === undefined && querySkeleton && (
          <div className="flex w-full flex-col items-center gap-4" role="status" aria-busy="true" aria-label={t("files.share.loading")}>
            <Skeleton decorative className="h-[60vh] w-full rounded-xl" />
            <SkeletonText role={undefined} aria-live={undefined} aria-busy={undefined} aria-hidden="true" noOfLines={1} className="max-w-[16rem] items-center" lineClassName="h-3" />
          </div>
        )}

        {share === null && (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
            <p className="text-sm font-semibold">{t("files.share.gone.title")}</p>
            <p className="text-xs text-text-muted">
              {t("files.share.gone.body")}
            </p>
            <a href={editorUrl}>
              <Button size="large">
                <Pencil className="h-4 w-4" />
                {t("files.share.openEditor")}
              </Button>
            </a>
          </div>
        )}

        {/* Paused, expired, or past its view limit: the owner's choice, so it
            says so instead of pretending the link never existed. The image is
            not sent for these — `shares.get` withholds it server-side. */}
        {share && share.status === "unavailable" && (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
            <p className="text-sm font-semibold">
              {share.reason === "expired"
                ? t("files.share.expired")
                : share.reason === "views"
                  ? t("files.share.viewLimit")
                  : t("files.share.turnedOff")}
            </p>
            <p className="text-xs text-text-muted">
              {share.title
                ? t("files.share.unavailable.titled", { title: share.title, date: formatShareDate(share.createdAt) })
                : t("files.share.unavailable", { date: formatShareDate(share.createdAt) })}
            </p>
            <a href={editorUrl}>
              <Button size="large">
                <Pencil className="h-4 w-4" />
                {t("files.share.openEditor")}
              </Button>
            </a>
          </div>
        )}

        {share && share.status === "live" && (
          <ShareReady key={token} share={share} editorUrl={editorUrl} loadingShown={loadingShown} />
        )}
      </main>
    </div>
  );
}

interface ShareData {
  imageUrl: string;
  canvasW: number;
  canvasH: number;
  title: string | null;
  views: number;
  createdAt: number;
}

function ShareReady({ share, editorUrl, loadingShown = false }: { share: ShareData; editorUrl: string; loadingShown?: boolean }) {
  const t = useT();
  const [attempt, setAttempt] = useState(0);
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      // Fetch → blob so the `download` attribute works across the storage origin.
      const resp = await fetch(share.imageUrl);
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const stem = (share.title ?? "image").replace(/\.[^.]+$/, "");
      a.download = `${stem}-shared.png`;
      a.click();
      revokeObjectUrlLater(url);
    } catch {
      // Fall back to opening the raw image if the fetch is blocked.
      window.open(share.imageUrl, "_blank", "noopener");
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success(t("toast.link.shareCopied"));
    } catch {
      toast.info(window.location.href);
    }
  };

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div
        className="overflow-hidden rounded-xl border border-border bg-bg-secondary shadow-2xl"
        style={{ width: `min(100%, ${70 * share.canvasW / Math.max(1, share.canvasH)}vh)`, aspectRatio: `${share.canvasW} / ${Math.max(1, share.canvasH)}` }}
      >
        <ShareImage key={attempt} src={share.imageUrl} alt={share.title ?? t("files.share.heading")} loadingShown={loadingShown} onRetry={() => setAttempt((n) => n + 1)} />
      </div>

      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-text-muted">
        {share.title && <span className="font-medium text-text-primary">{share.title}</span>}
        <span>{share.canvasW}×{share.canvasH}</span>
        <span>·</span>
        <span>{t("files.share.views", { count: share.views })}</span>
        <span>·</span>
        <span>{formatShareDate(share.createdAt)}</span>
      </div>

      <div className="flex w-full max-w-md flex-wrap gap-2">
        <Button size="large" className="flex-1" onClick={handleDownload} disabled={downloading}>
          {downloading ? (
            <Spinner size={16} />
          ) : (
            <Download className="h-4 w-4" />
          )}
          {t("files.share.download")}
        </Button>
        <Button size="large" className="flex-1" onClick={handleCopyLink}>
          <Link2 className="h-4 w-4" />
          {t("files.share.copyLink")}
        </Button>
        <a href={editorUrl} className="flex-1">
          <Button size="large" className="w-full">
            <Pencil className="h-4 w-4" />
            {t("files.share.openEditor")}
          </Button>
        </a>
      </div>
    </div>
  );
}

function ShareImage({ src, alt, loadingShown, onRetry }: { src: string; alt: string; loadingShown: boolean; onRetry: () => void }) {
  const t = useT();
  return <DecodedImage source={src} alt={alt} className="block size-full object-contain" loadingShown={loadingShown} fallback={
    <div className="flex size-full flex-col items-center justify-center gap-3 p-4">
      <p role="status" className="text-sm">{t("files.share.imageFailed")}</p>
      <Button onClick={onRetry}>{t("files.share.retry")}</Button>
    </div>
  } />;
}
