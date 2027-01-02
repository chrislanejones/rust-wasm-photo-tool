// The Export dialog: one step, and it adapts to the task (Chris, 11-24-2026,
// after a design review: "a settings panel, not an export dialog"). Nothing is
// shown grayed out just to keep the dialog's shape; a row that cannot apply is
// left out, and the dialog's height follows what you are doing.
//
//   Selected image                     All images (N)
//   1. What        Selected image | All images (N)
//                  2+ ticked in the gallery: Selected images (N) | All images
//                  (N), opening on the ticked ones, which adapt as All does
//   2. File Name   name + its extension, one box,    Recipe: menu + Save recipe,
//                  then Recipe (Raster): menu +       then Batch settings
//                  Save recipe, the image's settings
//   3. Format      ONE row of tiles named for the format, grouped:
//                  JPEG PNG WebP AVIF (+ plugins) · SVG · IHORSE ORA PSD. A group
//                  that can't apply is left out: SVG unless an image was
//                  uploaded as SVG, ORA/PSD on All (no layers in a ZIP). A
//                  raster format on every open. One line under the row says
//                  what the picked one is for. (Until 11-28-2026 a "Kind of
//                  file" row, Raster | Vector | With Layers, sat above it.)
//   4. Privacy & Metadata   a drop-down, shut, its choice on the right (ADR-108)
//   5. Footer      what you'll get ("photo.jpg · 1 image · JPEG" / "3 images ·
//                  JPEG · ZIP") with how compressed it is pushed to the right
//                  ("42% compressed" / "2 of 3 compressed"), the quiet actions
//                  (Share link, Clipboard / Share All · Soon) and ONE solid
//                  primary: Download JPEG / Download ZIP
//
// A recipe (row 2) applies to a raster-format download of either scope (Chris,
// 11-24-2026: "can single image have recipe too"). On Selected it shapes the
// one file — size, format, quality, camera info — and the name stays the
// field's; the extension, the summary and the button follow its format.
//
// Row 1 is the top bar's ToggleButtonGroup in select mode — a radio group,
// one Tab stop, arrow keys. Row 3 is the Shapes picker's ToolButtonGroup
// (stacked, `columns="row"`): ONE radio group across all its groups.
//
// The parent (AppShell) still decides what a download writes from `format`:
// "svg" on All images zips the SVGs, anything else zips in `zipFormat`.
// Picking a tile here therefore just picks that format.
//
// SVG passthrough: the SVG tile writes the uploaded SVG back out, cropped the
// way the image was cropped (lib/svgPassthrough.ts), a zip of them on All.
//
// State lives INSIDE DialogContent on purpose: Radix unmounts the content when
// the dialog closes, so every open starts fresh with no reset effect.
import type { ExportFormat } from "@/lib/exportImage";
import type { PhotoEntry } from "@/features/gallery/GalleryBar";
import * as React from "react";
import {
  ClipboardCopy,
  Download,
  FolderArchive,
  Image as ImageIcon,
  Images,
  Share2,
} from "lucide-react";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PanelAction } from "@/components/ui/panel-action-bar";
import { ToolButtonGroup } from "@/components/ui/tool-button-group";
import { ToggleButtonGroup } from "@/components/ui/toggle-button-group";
import { ExportFileNameField } from "@/components/ExportFileNameField";
import {
  FileAvifIcon,
  FileJpegIcon,
  FileOraIcon,
  FilePngIcon,
  FilePsdIcon,
  FileSvgIcon,
  FileWebpIcon,
  makeFileTypeIcon,
} from "@/components/icons/FileTypeIcons";
import type {
  DownloadFormat,
  DownloadFormatOption,
} from "@/app/session/useDownloadFormat";
import type { ActiveFormat } from "@/lib/plugins";
import { ZipRecipePicker } from "@/components/ZipRecipePicker";
import { CameraInfoPicker } from "@/components/CameraInfoPicker";
import { ExportSizeLimit, type ExportSizeLimitWiring, type InnerWindow } from "@/components/ExportSizeLimit";
import { QualityProof, type QualityPick } from "@/components/QualityProof";
import { ResponsiveSet } from "@/components/ResponsiveSet";
import { sanitizeExportStem } from "@/lib/exportFileName";
import { resultHead } from "@/lib/exportUnderLimit";
import { canProof } from "@/lib/qualityProof";
import { cameraInfoOf } from "@/lib/exif/cameraInfo";
import { usePreferences } from "@/lib/preferences";
import { useExportLimitStore } from "@/stores/useExportLimitStore";
import { recipeName } from "@/lib/recipeText";
import { useZipRecipe } from "@/stores/useZipRecipeStore";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { sizeDeltaPercent } from "@/lib/sizeDelta";
import { CONFIRM_AFFIRMATIVE, PANEL_DIVIDER } from "@/lib/styles";
import { useExportTicks } from "@/lib/exportTicks";
import { useT } from "@/lib/i18n";
import { RichText } from "@/components/ui/rich-text";
import { cn } from "@/lib/utils";

/** The format picker's ids: every real download format (PSD among them,
 *  built in since docs/22) and the formats the active plugins add (Settings →
 *  Plugins, lib/plugins — their manifest ids). */
type FormatTileId = DownloadFormat;
/** What a download writes: the open photo; the 2+ photos ticked in the gallery,
 *  as a ZIP; every photo, as a ZIP. */
type Scope = "selected" | "ticked" | "all";
type Kind = "raster" | "vector" | "layers";

/** Files that hold every layer of the project rather than one picture. */
const LAYERED_IDS: FormatTileId[] = ["ihorse", "ora", "psd"];
/** A plugin format is "With Layers" when its id is one of those, or its own
 *  hint says so ("Layered · Photoshop"). */
const isLayeredPlugin = (p: ActiveFormat) =>
  LAYERED_IDS.includes(p.format.id as FormatTileId) || /^Layered\b/i.test(p.format.hint);

/** What a recipe's format writes — local copies, because lib/exportImage
 *  pulls in the engine and this dialog imports its types only. */
const RECIPE_EXT: Record<ExportFormat, string> = { jpeg: ".jpg", png: ".png", webp: ".webp", avif: ".avif" };
const RECIPE_LABEL: Record<ExportFormat, string> = { jpeg: "JPEG", png: "PNG", webp: "WebP", avif: "AVIF" };

/** The file-type glyphs carry lettering, so they get a larger slot than the
 *  tile's default 24px icon. Inline size, not a class: ToolButton's
 *  `[&_svg]:h-6` is a descendant selector and would outrank a plain `h-8`.
 *  Module scope so each tile keeps one component identity across renders. */
const BIG = { width: 32, height: 32 };
/** The .ihorse tile's glyph: the lettered file icon plugins get, made once. */
const IhorseGlyph = makeFileTypeIcon("IH");
const FORMAT_TILE_ICONS: Record<string, React.ComponentType> = {
  jpeg: () => <FileJpegIcon style={BIG} />,
  png: () => <FilePngIcon style={BIG} />,
  webp: () => <FileWebpIcon style={BIG} />,
  avif: () => <FileAvifIcon style={BIG} />,
  ihorse: () => <IhorseGlyph style={BIG} />,
  ora: () => <FileOraIcon style={BIG} />,
  svg: () => <FileSvgIcon style={BIG} />,
  psd: () => <FilePsdIcon style={BIG} />,
};

/** A plugin format's glyph: the same lettered file icon, made once per label
 *  and kept, so the tile's component identity is stable across renders. */
const PLUGIN_TILE_ICONS = new Map<string, React.ComponentType>();
function pluginTileIcon(label: string): React.ComponentType {
  let icon = PLUGIN_TILE_ICONS.get(label);
  if (!icon) {
    const Glyph = makeFileTypeIcon(label.slice(0, 4).toUpperCase());
    icon = () => <Glyph style={BIG} />;
    PLUGIN_TILE_ICONS.set(label, icon);
  }
  return icon;
}

interface DownloadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** How many images are open — Download All needs two or more. */
  photoCount: number;
  formats: DownloadFormatOption[];
  /** Formats the active plugins add, after the built-ins. Whole-project
   *  files like ORA, so they sit on Selected only, never on All. */
  pluginFormats: ActiveFormat[];
  format: DownloadFormat;
  onFormatChange: (format: DownloadFormat) => void;
  fileName: {
    value: string;
    defaultStem: string;
    onChange: (value: string) => void;
  };
  /** Extension shown after the name — follows the format the browser will
   *  actually write. */
  ext: string;
  /** "Download JPEG" / "Download ORA", in English whatever the language: the
   *  dialog reads the format's name out of it and words its own button. */
  downloadLabel: string;
  onDownload: () => void;
  /** The Share link action, already wired (ShareButton). */
  shareAction: React.ReactNode;
  onCopy: () => void;
  /** The ZIP, of the photos the scope names: the ticked ones, or all. */
  onDownloadZip: (photos: PhotoEntry[]) => void;
  /** The raster format the zip writes every image in — the store's export
   *  format, which an ORA pick on "Selected" leaves alone. Lights a tile. */
  zipFormat: ExportFormat;
  /** What the browser will ACTUALLY write for it ("PNG" for an AVIF it
   *  cannot encode), so the button never promises a format it won't deliver. */
  zipLabel: string;
  /** Where the SVG tile is live: `selected` — the open image is an SVG;
   *  `ticked` / `all` — how many of the ticked / of all the images are. */
  svg: { selected: boolean; ticked?: number; all: number };
  /** Export › "Under N KB": the row's wiring. Shown on Selected image for a
   *  built-in raster format with no recipe; omitted, the row never shows. */
  sizeLimit?: ExportSizeLimitWiring;
}

export function DownloadDialog({ open, onOpenChange, ...rest }: DownloadDialogProps) {
  /** Closes the window open over this one (Compare qualities, Responsive
   *  set), when there is one. */
  const inner = React.useRef<InnerWindow>(null);
  /** The same for Limit file size's Compare, which its own row opens. */
  const compare = React.useRef<InnerWindow>(null);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* ~600px (max-w-xl, 576): the format tiles fit four across. Capped at
          the window's height with the body scrolling (ColorPickerDialog's
          pattern): in a short window the dialog ran off both edges, its
          Download out of reach, and "Under N KB" makes it taller still. */}
      <DialogContent
        className="flex max-h-[calc(100dvh-2rem)] max-w-xl flex-col"
        // Radix hands Escape to a new top window a moment after it is drawn.
        // Until then this one still hears it, and would close with both.
        onEscapeKeyDown={(e) => {
          const close = inner.current?.close ?? compare.current?.close;
          if (!close) return;
          e.preventDefault();
          close();
        }}
      >
        <ExportBody {...rest} innerRef={inner} compareRef={compare} />
      </DialogContent>
    </Dialog>
  );
}

function ExportBody({
  photoCount,
  formats,
  pluginFormats,
  format,
  onFormatChange,
  fileName,
  ext,
  downloadLabel,
  onDownload,
  shareAction,
  onCopy,
  onDownloadZip,
  zipFormat,
  zipLabel,
  svg,
  sizeLimit,
  innerRef,
  compareRef,
}: Omit<DownloadDialogProps, "open" | "onOpenChange"> & {
  innerRef: React.Ref<InnerWindow>;
  compareRef: React.Ref<InnerWindow>;
}) {
  const t = useT();
  const multi = photoCount > 1;
  const pickedRecipe = useZipRecipe();
  const photos = useGalleryStore((s) => s.photos);
  const activePhotoId = useGalleryStore((s) => s.activePhotoId);
  const imageSavings = useGalleryStore((s) => s.imageSavings);
  // The gallery's ticks decide the left tab (Chris, 12-18-2026): with two or
  // more ticked it IS those photos. Every photo ticked is All images, alone.
  // (One ticked is the open photo by now: useExportActions opens it.)
  // In Batch a tick is an Exception, so it counts for nothing (exportTicks).
  const ticks = useExportTicks();
  const ticked = photos.filter((p) => ticks.has(p.id));
  const leftScope: Scope = ticked.length < 2 ? "selected" : ticked.length === photos.length ? "all" : "ticked";
  const [allPicked, setAllPicked] = React.useState(false);
  // An image deleted down to one while the dialog is open: back to Selected.
  const scope: Scope = !multi ? "selected" : allPicked ? "all" : leftScope;
  const zipPhotos = scope === "ticked" ? ticked : photos;
  const scopeCount = scope === "ticked" ? ticked.length : photoCount;
  const svgIn = (s: Scope) => (s === "selected" ? Number(svg.selected) : s === "ticked" ? (svg.ticked ?? 0) : svg.all);

  const pluginIds = new Set(pluginFormats.map((p) => p.format.id));
  const kindOfFormat = (f: DownloadFormat): Kind =>
    f === "svg"
      ? "vector"
      : LAYERED_IDS.includes(f) || pluginFormats.some((p) => p.format.id === f && isLayeredPlugin(p))
        ? "layers"
        : "raster";

  const vectorOn = svgIn(scope) > 0;
  const layersOn = scope === "selected";
  // The kind the format already is, unless this scope cannot have it.
  const wanted = kindOfFormat(format);
  const kind: Kind =
    (wanted === "vector" && !vectorOn) || (wanted === "layers" && !layersOn) ? "raster" : wanted;

  // Every open starts on Raster (Chris, 11-23-2026), whatever was picked last
  // time: an ORA or SVG pick is for that one download, not a new default.
  // This body mounts fresh on each open (Radix unmounts closed content), so
  // a mount effect is "on open".
  React.useEffect(() => {
    if (kindOfFormat(format) !== "raster") onFormatChange(zipFormat);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- on open only
  }, []);

  const pickScope = (next: Scope) => {
    setAllPicked(next === "all");
    // Leaving a kind the new scope cannot have: the parent writes from
    // `format`, so it moves to the raster format too.
    // A plugin format is Selected only too: kept on All it would hide the
    // recipe while the ZIP still used it (camera info included).
    const k = kindOfFormat(format);
    if (
      (next !== "selected" && (k === "layers" || pluginIds.has(format))) ||
      (k === "vector" && svgIn(next) === 0)
    ) {
      onFormatChange(zipFormat);
    }
  };

  // ── Row 4's tiles, per kind ────────────────────────────────────────────
  // Each tile is named for its format ("JPEG"); `hint` is the line under the
  // row, which says what it is for. No kind words ("vector", "layered"): the
  // Kind row says that (Chris, 11-23-2026).
  type Tile = {
    id: FormatTileId;
    label: string;
    icon: React.ComponentType;
    title: string;
    hint: string;
    disabled?: boolean;
    groupStart?: boolean;
  };
  const pluginTile = ({ plugin, format: f }: ActiveFormat): Tile => ({
    id: f.id as FormatTileId,
    label: f.label,
    icon: FORMAT_TILE_ICONS[f.id] ?? pluginTileIcon(f.label),
    title: t("download.format.plugin", { format: f.label, hint: f.hint, plugin: plugin.name }),
    hint: f.hint,
  });
  const rasterTiles: Tile[] = [
    ...formats
      .filter((f) => kindOfFormat(f.value) === "raster")
      .map((f) => ({
        id: f.value as FormatTileId,
        label: f.label,
        icon: FORMAT_TILE_ICONS[f.value],
        title: `${f.label} — ${f.hint}`,
        hint: f.hint,
      })),
    // Plugin formats write one image each, so they are Selected only.
    ...(scope === "selected"
      ? [...pluginFormats]
          .filter((p) => !isLayeredPlugin(p))
          .sort((a, b) => a.format.label.localeCompare(b.format.label))
          .map(pluginTile)
      : []),
  ];
  const svgHint = t("download.format.svg");
  const vectorTiles: Tile[] = [
    {
      id: "svg",
      label: "SVG",
      icon: FORMAT_TILE_ICONS.svg,
      title: vectorOn ? `SVG — ${svgHint}` : t("download.format.svg.unavailable"),
      hint: svgHint,
      disabled: !vectorOn,
    },
  ];
  const layerTiles: Tile[] = [
    ...formats
      .filter((f) => kindOfFormat(f.value) === "layers")
      .map((f) => ({
        id: f.value as FormatTileId,
        label: f.label,
        icon: FORMAT_TILE_ICONS[f.value],
        title: `${f.label} — ${t("download.format.layers", { hint: f.hint })}`,
        hint: t("download.format.layers", { hint: f.hint }),
      })),
    ...[...pluginFormats].filter(isLayeredPlugin).map(pluginTile),
  ];
  // ONE Format row (11-28-2026, the A/B the 11-24 plan asked for): the
  // groups side by side, JPEG PNG WebP AVIF · SVG · ORA PSD. A group that
  // can't apply is LEFT OUT, the dialog's rule since 11-24: SVG unless an
  // image was uploaded as SVG, the layered files on All (one file at a time).
  const startGroup = (group: Tile[]): Tile[] =>
    group.map((tile, i) => (i === 0 ? { ...tile, groupStart: true } : tile));
  const tiles: Tile[] = [
    ...rasterTiles,
    ...(vectorOn ? startGroup(vectorTiles) : []),
    ...(layersOn ? startGroup(layerTiles) : []),
  ];
  const tileValue: FormatTileId = kind === "raster" ? (kindOfFormat(format) === "raster" ? format : zipFormat) : format;
  const pickedTile = tiles.find((tile) => tile.id === tileValue);
  const allSvg = scope !== "selected" && kind === "vector";
  // A recipe shapes a Raster download in a built-in format; a plugin format
  // writes its own file and takes none.
  const recipeFits = kind === "raster" && !pluginIds.has(tileValue);
  const recipe = recipeFits ? pickedRecipe : null;

  const zipAs = allSvg ? "SVG" : recipe ? recipeName(recipe) : zipLabel;
  const zipCount = allSvg ? svgIn(scope) : scopeCount;
  // "Under N KB" (ExportSizeLimit): one file, a built-in raster format, no
  // recipe (a recipe sets its own quality). While it is on, Download writes
  // the measured file or nothing: it waits for a measurement that fits.
  const limitShown = !!sizeLimit && scope === "selected" && recipeFits && !recipe;
  const limitOn = useExportLimitStore((s) => s.enabled);
  const limitOutcome = useExportLimitStore((s) => s.outcome);
  const limitStatus = useExportLimitStore((s) => s.status);
  const limitActive = limitShown && limitOn;
  const measured = limitActive && limitStatus === "done" ? limitOutcome : null;
  const limitBlocks = limitActive && !measured?.fits;
  // Compare qualities (QualityProof): a quality picked by eye, with its
  // measured file. It belongs to this open dialog and to these exact inputs:
  // another photo, edit, size, format or camera info and it no longer
  // applies, and Resize & Compress's Quality is never written.
  const [prefs] = usePreferences();
  const cameraInfo = cameraInfoOf(prefs);
  const proofKey = sizeLimit ? `${sizeLimit.docKey}|${sizeLimit.format}|${cameraInfo}` : "";
  const [proofing, setProofing] = React.useState(false);
  const [picked, setPicked] = React.useState<QualityPick | null>(null);
  // Dropped, not hidden: coming back to the same inputs must not revive it.
  if (picked && picked.key !== proofKey) setPicked(null);
  const pick = limitShown && picked?.key === proofKey ? picked : null;
  // `ext` is what the browser will really write, so an AVIF it can only save
  // as PNG has no quality to compare.
  const proofShown =
    limitShown && !limitActive && !!sizeLimit && canProof(sizeLimit.format) && ext === RECIPE_EXT[sizeLimit.format];
  const pickUsed = pick && !limitActive ? pick : null;
  // Responsive set: its own ZIP of this one photo. It takes the name typed
  // above, else the photo's own (`naji-480.webp`, no "-revised"), and the
  // quality in use; a recipe and the limit are for the one plain file.
  const [settingUp, setSettingUp] = React.useState(false);
  const innerOpen = proofing || settingUp;
  React.useImperativeHandle(
    innerRef,
    () => ({
      close: innerOpen
        ? () => {
            setProofing(false);
            setSettingUp(false);
          }
        : null,
    }),
    [innerOpen],
  );
  const prepareSet = scope === "selected" && kind === "raster" ? sizeLimit?.prepareSet : undefined;
  const setQuality = pick?.quality ?? sizeLimit?.maxQuality ?? 100;
  const setStem =
    sanitizeExportStem(fileName.value === fileName.defaultStem ? fileName.defaultStem.replace(/-revised$/, "") : fileName.value) ??
    "image";
  const download = () => {
    if (pickUsed) sizeLimit?.download(pickUsed.blob);
    else if (!limitActive) onDownload();
    else if (measured?.fits) sizeLimit?.download(measured.blob);
  };
  // On Selected the recipe's format is what gets written — or, under a
  // limit, the format the measured bytes actually are.
  const fileExt =
    scope === "selected" && recipe ? RECIPE_EXT[recipe.format] : measured ? RECIPE_EXT[measured.format] : ext;
  const labelFormat = /^Download\s+(.+)$/.exec(downloadLabel)?.[1];
  const plainLabel =
    format === "ihorse"
      ? t("download.button.project")
      : labelFormat
        ? t("download.button", { format: labelFormat })
        : downloadLabel;
  const primaryLabel =
    scope === "selected" && recipe
      ? t("download.button", { format: RECIPE_LABEL[recipe.format] })
      : measured
        ? t("download.button", { format: RECIPE_LABEL[measured.format] })
        : plainLabel;
  // The footer's "what you'll get" line.
  const formatName = recipe
    ? recipeName(recipe)
    : measured
      ? RECIPE_LABEL[measured.format]
      : pickUsed
        ? resultHead(t, { ...pickUsed, bytes: pickUsed.blob.size, lossless: false })
        : (labelFormat ?? plainLabel);
  const fileTitle = `${fileName.value.trim() || fileName.defaultStem}${fileExt}`;

  // How compressed it is, on the footer's right: the open image's size against
  // its upload (the gallery badge's number, lib/sizeDelta), or how many of the
  // ZIP's images are smaller than their upload. An SVG ZIP is the uploads as
  // they are, so it says nothing. Neither does a recipe: it re-encodes, so the
  // gallery's number is not what it downloads (QC 11-26-2026).
  const deltaOf = (p: (typeof photos)[number]) => sizeDeltaPercent(p) ?? imageSavings[p.id]?.savingsPercent ?? 0;
  const active = photos.find((p) => p.id === activePhotoId);
  const compressedBy = (d: number) =>
    d > 0
      ? t("download.compressed", { percent: d })
      : d < 0
        ? t("download.larger", { percent: -d })
        : t("download.notCompressed");
  let compressed = "";
  if (recipe) {
    // Left empty: see above.
  } else if (limitActive) {
    // Under N KB writes the measured file, so the number is that file's bytes
    // against the upload (the same rule as the gallery's), and nothing while
    // it measures: never the stored edit's, which is not what downloads.
    const d =
      measured && active
        ? sizeDeltaPercent({ byteSize: measured.bytes, originalByteSize: active.originalByteSize })
        : null;
    compressed = d === null ? "" : compressedBy(d);
  } else if (pickUsed) {
    const d = active
      ? sizeDeltaPercent({ byteSize: pickUsed.blob.size, originalByteSize: active.originalByteSize })
      : null;
    compressed = d === null ? "" : compressedBy(d);
  } else if (scope === "selected") {
    compressed = compressedBy(active ? deltaOf(active) : 0);
  } else if (!allSvg) {
    compressed = t("download.compressedCount", {
      done: zipPhotos.filter((p) => deltaOf(p) > 0).length,
      total: zipPhotos.length,
    });
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t("download.title")}</DialogTitle>
      </DialogHeader>
      <DialogBody className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto">
        <DialogDescription className="sr-only">
          {t("download.description")}
        </DialogDescription>

        {/* 1. What */}
        <ToggleButtonGroup
          mode="select"
          aria-label={t("download.what")}
          fill
          items={[
            ...(leftScope === "all"
              ? []
              : [
                  {
                    key: "selected",
                    icon: leftScope === "ticked" ? Images : ImageIcon,
                    label: leftScope === "ticked" ? t("download.what.ticked", { count: ticked.length }) : t("download.what.selected"),
                    active: scope !== "all",
                    onToggle: () => pickScope(leftScope),
                  },
                ]),
            {
              key: "all",
              icon: FolderArchive,
              label: t("download.what.all", { count: photoCount }),
              active: scope === "all",
              onToggle: () => pickScope("all"),
              disabled: !multi,
            },
          ]}
        />

        {/* 2. File Name + Recipe (Selected) or Recipe + Batch settings (All).
            Each image in a ZIP keeps its own name, so All has no name field.
            A recipe is for Raster: an SVG is the uploaded file as it is, a
            layered file is the whole project, and a plugin format writes
            its own file. */}
        {scope === "selected" ? (
          <>
            <ExportFileNameField
              value={fileName.value}
              defaultStem={fileName.defaultStem}
              onChange={fileName.onChange}
              ext={fileExt}
              onSubmit={download}
            />
            {recipeFits && <ZipRecipePicker zipFormat={zipFormat} scope="selected" size={sizeLimit?.size} />}
          </>
        ) : (
          recipeFits && <ZipRecipePicker zipFormat={zipFormat} scope="all" zipPhotos={zipPhotos} />
        )}

        {/* 3. Format — ONE row of the Shapes picker's tiles, named for the
            format, grouped raster · vector · layered, and one line saying
            what the picked one is for. There is no Kind row: the groups ARE
            the kinds, and a group that can't apply is left out. */}
        <div className="space-y-2">
          <ToolButtonGroup<FormatTileId>
            aria-label={t("download.format")}
            stacked
            columns="row"
            value={tileValue}
            onChange={(id) => {
              const tile = tiles.find((o) => o.id === id);
              if (tile && !tile.disabled) onFormatChange(id as DownloadFormat);
            }}
            options={tiles.map(({ hint: _hint, ...tile }) => tile)}
          />
          <p data-testid="export-format-says" className="text-2xs text-theme-muted-foreground">
            {pickedTile && !pickedTile.disabled ? `${pickedTile.label} — ${pickedTile.hint}` : ""}
          </p>
          {allSvg && svgIn(scope) < scopeCount && (
            <p className="text-2xs text-theme-muted-foreground">
              {t("download.svgOnly", { count: svgIn(scope) })}
            </p>
          )}
        </div>

        {/* 3¼. Compare qualities — a lossy Selected export, limit off. */}
        {proofShown && sizeLimit && (
          <div className="flex items-center gap-2">
            <span data-testid="export-quality" className="text-xs tabular-nums text-text-primary">
              {t("exportProof.quality", { quality: pick?.quality ?? sizeLimit.maxQuality })}
            </span>
            <PanelAction className="ml-auto" onClick={() => setProofing(true)}>
              {t("exportProof.open")}
            </PanelAction>
          </div>
        )}
        {proofShown && proofing && sizeLimit && (
          <QualityProof
            inputKey={proofKey}
            format={sizeLimit.format}
            cameraInfo={cameraInfo}
            quality={pick?.quality ?? sizeLimit.maxQuality}
            prepare={sizeLimit.prepare}
            onOpenChange={setProofing}
            onUse={(next) => {
              setPicked(next);
              setProofing(false);
            }}
          />
        )}

        {/* 3⅜. Responsive set — several sizes of this photo in one ZIP. */}
        {prepareSet && sizeLimit && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-text-primary">{t("responsiveSet.row")}</span>
            <PanelAction data-testid="responsive-set-open" className="ml-auto" onClick={() => setSettingUp(true)}>
              {t("responsiveSet.open")}
            </PanelAction>
            {settingUp && (
              <ResponsiveSet
                inputKey={`${sizeLimit.docKey}|${cameraInfo}|${setQuality}`}
                stem={setStem}
                quality={setQuality}
                cameraInfo={cameraInfo}
                prepare={prepareSet}
                onOpenChange={setSettingUp}
              />
            )}
          </div>
        )}

        {/* 3½. Under N KB — opt-in, Selected raster only. */}
        {limitShown && sizeLimit && (
          <ExportSizeLimit
            innerRef={compareRef}
            format={sizeLimit.format}
            maxQuality={pick?.quality ?? sizeLimit.maxQuality}
            docKey={sizeLimit.docKey}
            prepare={sizeLimit.prepare}
            onResize={sizeLimit.onResize}
          />
        )}

        {/* 4. Privacy & Metadata (ADR-108), a drop-down. An SVG carries no
            camera info. */}
        {kind !== "vector" && (
          <CameraInfoPicker variant="dropdown" recipeChoice={recipe?.cameraInfo} />
        )}

        {/* 5. Footer: what you'll get, the quiet actions, ONE primary — the
            confirm dialogs' solid "yes, do it" fill. */}
        <div data-slot="export-footer" className={cn(PANEL_DIVIDER, "space-y-3")}>
          {/* What you'll get on the left, how compressed on the right. */}
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 text-2xs text-theme-muted-foreground">
            <p id="export-summary" className="truncate">
              {scope === "selected" ? (
                <RichText
                  text={t("download.summary.one", { file: fileTitle, format: formatName })}
                  tags={{ file: (name) => <span className="font-mono text-text-primary">{name}</span> }}
                />
              ) : (
                t("download.summary.zip", { count: zipCount, format: zipAs })
              )}
            </p>
            {compressed && (
              <p data-testid="export-compressed" className="text-right tabular-nums">
                {compressed}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {scope === "selected" ? (
              <>
                {shareAction}
                <PanelAction icon={ClipboardCopy} onClick={onCopy}>
                  {t("download.clipboard")}
                </PanelAction>
                <PanelAction
                  icon={Download}
                  onClick={download}
                  disabled={limitBlocks}
                  aria-describedby="export-summary"
                  title={limitBlocks ? t("download.waiting") : undefined}
                  className={cn("ml-auto", CONFIRM_AFFIRMATIVE)}
                >
                  {primaryLabel}
                </PanelAction>
              </>
            ) : (
              <>
                <PanelAction icon={Share2} disabled title={t("download.shareAll.tooltip")}>
                  {t("download.shareAll")}
                </PanelAction>
                <PanelAction
                  icon={FolderArchive}
                  onClick={() => onDownloadZip(zipPhotos)}
                  aria-describedby="export-summary"
                  className={cn("ml-auto", CONFIRM_AFFIRMATIVE)}
                >
                  {t("download.button.zip", { count: zipCount })}
                </PanelAction>
              </>
            )}
          </div>
        </div>
      </DialogBody>
    </>
  );
}
