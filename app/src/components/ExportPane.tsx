import { useRef, useState } from "react";
import { AsyncStatus } from "@/components/ui/async-status";
import { useAsyncTask } from "@/hooks/useAsyncTask";
import { isSuperseded } from "@/lib/engine/superseded";
import type { MutableRefObject } from "react";
import type { ImageHorseTool } from "stamp_tool";
import { FolderOpen, Package, Puzzle, Save, Sparkles, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { downloadOraWithToast, openOraAsNewPhoto } from "@/lib/openraster";
import { downloadIhorseWithToast, openIhorseAsNewPhoto } from "@/lib/ihorse";
import { downloadPsdWithToast, openPsdWithToast, PSD_ACCEPT } from "@/lib/psd";
import { PaneHeading } from "@/components/ui/pane-heading";
import { baseFileName } from "@/lib/openraster/download";
import {
  downloadPluginFormatWithToast,
  importPluginFormatAsNewPhoto,
  type ActiveFormat,
} from "@/lib/plugins";
import { useActivePluginFormats } from "@/hooks/usePlugins";
import { navigateTo } from "@/features/routing";
import type { AddPhotosResult } from "@/lib/addPhotosResult";

export interface OpenRasterControls {
  stampToolRef: MutableRefObject<ImageHorseTool | null>;
  flushToCanvas: () => void;
  syncState: () => void;
  /** Active photo's name, used as the downloaded .ora's filename (minus its
   *  own extension). Falls back to "image-horse" when there's no active photo. */
  imageName?: string | null;
  /** Adds a new gallery photo — the same funnel Browse Files/Paste/Sample
   *  Images use. Import lands here too: it must never overwrite whatever
   *  photo is currently open, so it always creates a new entry instead. */
  onAddPhotos: (
    files: File[],
    opts?: { skipArtboard?: boolean },
  ) => Promise<AddPhotosResult | void>;
}

/**
 * Settings → Import / Export pane. First the native project file (.ihorse,
 * ADR-117): every layer, live text and shapes, masks and overlays, back as
 * they were. Then OpenRaster (.ora) — an open, layered ZIP container that also opens
 * in Krita, GIMP, and other editors. See docs/07-OpenRaster.md. Then
 * Photoshop (.psd), built in (docs/22-Native-PSD-Plan.md).
 *
 * v1 scope: layer name/opacity/visibility/active-layer survive the round
 * trip; live text/shape annotations are flattened into pixels on export
 * (lossy but correct-looking) rather than round-tripped losslessly — that's
 * Phase 3.
 */
export function ExportPane({
  stampToolRef,
  flushToCanvas,
  syncState,
  imageName,
  onAddPhotos,
}: OpenRasterControls) {
  const [busy, setBusy] = useState<
    "export" | "import" | "save-project" | "open-project" | "sample" | "psd-import" | "psd-export" | null
  >(null);
  const projectInputRef = useRef<HTMLInputElement>(null);
  const psdInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Formats the active plugins add (Settings → Plugins). Empty while the
  // master switch is off, so this pane is exactly the .ora pane it was.
  const pluginFormats = useActivePluginFormats();
  const [pluginBusy, setPluginBusy] = useState<string | null>(null);
  const pluginInputRef = useRef<HTMLInputElement>(null);
  // One hidden input serves every plugin format: the button that opens it
  // sets `accept` and remembers which format asked, synchronously, inside the
  // click — a file picker only opens from a user gesture.
  const pendingImportRef = useRef<ActiveFormat | null>(null);

  const handlePluginExport = async ({ format }: ActiveFormat) => {
    setPluginBusy(`export:${format.id}`);
    await downloadPluginFormatWithToast({
      format,
      stampToolRef,
      fileStem: baseFileName(imageName),
    });
    setPluginBusy(null);
  };

  const handlePluginImportFile = async (file: File, { format }: ActiveFormat) => {
    setPluginBusy(`import:${format.id}`);
    try {
      const { layers, notes } = await importPluginFormatAsNewPhoto(
        format,
        file,
        stampToolRef,
        onAddPhotos,
      );
      flushToCanvas();
      syncState();
      toast.success(`Imported ${format.extension} as a new photo`, {
        description: [`Restored ${layers} layer${layers === 1 ? "" : "s"}.`, ...notes].join(" "),
        duration: notes.length ? 10000 : undefined,
      });
    } catch (err) {
      console.error(`Import ${format.extension} failed:`, err);
      toast.error(
        err instanceof Error ? err.message : `Couldn't import that ${format.extension} file.`,
      );
    } finally {
      setPluginBusy(null);
    }
  };
  const anyBusy = busy !== null || pluginBusy !== null;

  const handleSaveProject = async () => {
    setBusy("save-project");
    try {
      await downloadIhorseWithToast({ stampToolRef, imageName });
    } finally {
      setBusy(null);
    }
  };

  // Open on the same async grammar as .ora import below.
  const projectOpen = useAsyncTask();
  const lastProjectFile = useRef<File | null>(null);
  const [projectLayers, setProjectLayers] = useState(0);
  const handleOpenProject = async (file: File) => {
    lastProjectFile.current = file;
    setBusy("open-project");
    try {
      const result = await projectOpen.run(
        async ({ isCurrent }) => {
          const opened = await openIhorseAsNewPhoto(file, stampToolRef, onAddPhotos);
          if (!isCurrent()) return 0;
          flushToCanvas();
          syncState();
          return opened.layers;
        },
        { saved: true, timeoutMs: 120_000, timeoutMessage: "Opening timed out. A pending open may still finish." },
      );
      if (result.status === "done") setProjectLayers(result.value);
      if (result.status === "failed") console.error("Open .ihorse failed:", result.error);
    } finally {
      setBusy(null);
    }
  };

  // The sample project ships with the app (scripts/make-sample-ihorse.mjs
  // builds it) but is NOT precached: at 12 MB it is fetched when asked for, so
  // it needs the network once, and costs nothing for anyone who never opens it.
  const handleOpenSample = async () => {
    setBusy("sample");
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}samples/gifts-at-the-manger.ihorse`);
      if (!res.ok) throw new Error(`sample project: HTTP ${res.status}`);
      const file = new File([await res.blob()], "Gifts at the Manger.ihorse");
      await handleOpenProject(file);
    } catch (err) {
      console.error("Open sample project failed:", err);
      toast.error("Couldn't load the sample project.");
      setBusy(null);
    }
  };

  const handleExport = async () => {
    setBusy("export");
    try {
      await downloadOraWithToast({ stampToolRef, imageName });
    } finally {
      // A throw used to leave `busy` set and every button here disabled.
      setBusy(null);
    }
  };

  // Photoshop (.psd), built in (docs/22-Native-PSD-Plan.md). Both ends toast
  // for themselves; open lands as a new photo like every import here.
  const handlePsdImport = async (file: File) => {
    setBusy("psd-import");
    try {
      await openPsdWithToast(file, { stampToolRef, flushToCanvas, syncState, addImages: onAddPhotos });
    } finally {
      setBusy(null);
    }
  };
  const handlePsdExport = async () => {
    setBusy("psd-export");
    try {
      await downloadPsdWithToast({ stampToolRef, imageName });
    } finally {
      setBusy(null);
    }
  };

  // .ora import on the async grammar (Plan C §3): Importing… inline, then ✓,
  // or an Error that says what failed in words and offers Try again.
  const oraImport = useAsyncTask();
  const lastOraFile = useRef<File | null>(null);
  const [oraLayers, setOraLayers] = useState(0);
  const handleImportFile = async (file: File) => {
    lastOraFile.current = file;
    setBusy("import");
    try {
      const result = await oraImport.run(
        async ({ isCurrent }) => {
          const r = await openOraAsNewPhoto(file, stampToolRef, onAddPhotos);
          if (!isCurrent()) return 0;
          flushToCanvas();
          syncState();
          // What the file could not keep (a blend mode, a group) is said once, here.
          if (r.notes.length) toast.info(r.notes.join(" "), { duration: 10000 });
          return r.layers;
        },
        { saved: true, timeoutMs: 120_000, timeoutMessage: "Importing timed out. A pending import may still finish." },
      );
      if (result.status === "done") setOraLayers(result.value);
      if (result.status === "failed") console.error("Import .ora failed:", result.error);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Image Horse Project (.ihorse) — the native format, ADR-117 */}
      <div className="space-y-3">
        <PaneHeading title="Image Horse Project (.ihorse)">
          Save your layers, masks, text and shapes so you can continue editing
          on another device. Hidden layers and anything a mask hides are saved
          too, so anyone you send the file to can see them.
        </PaneHeading>
        <div className="grid grid-cols-2 gap-2">
          <Button size="large" disabled={anyBusy} onClick={() => void handleSaveProject()}>
            {busy === "save-project" ? <Spinner size={16} /> : <Save />}
            {busy === "save-project" ? "Saving…" : "Save project"}
          </Button>
          <Button size="large" disabled={anyBusy} onClick={() => projectInputRef.current?.click()}>
            {busy === "open-project" ? <Spinner size={16} /> : <FolderOpen />}
            {busy === "open-project" ? "Opening…" : "Open project"}
          </Button>
        </div>
        <Button variant="ghost" disabled={anyBusy} onClick={() => void handleOpenSample()} className="w-full">
          {busy === "sample" ? <Spinner size={16} /> : <Sparkles />}
          {busy === "sample" ? "Loading…" : "Explore a sample project"}
        </Button>
        <AsyncStatus
          state={projectOpen.state}
          error={
            projectOpen.error &&
            `Couldn't open that project. ${
              isSuperseded(projectOpen.error) ? "Another photo was loading at the same time." : projectOpen.error
            }`
          }
          processingLabel="Opening…"
          savedLabel={`Opened as a new photo · ${projectLayers} layer${projectLayers === 1 ? "" : "s"}`}
          action={{
            label: "Try again",
            onClick: () => {
              if (lastProjectFile.current) void handleOpenProject(lastProjectFile.current);
            },
          }}
        />
        <input
          ref={projectInputRef}
          type="file"
          accept=".ihorse"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = ""; // allow re-selecting the same file next time
            if (file) void handleOpenProject(file);
          }}
        />
      </div>

      {/* Import */}
      <div className="space-y-3 pt-4 border-t border-theme-sidebar-border">
        <PaneHeading title="Import">
          Open an OpenRaster (.ora) project as a new photo, with its full
          layer stack restored. Your currently open photo is untouched.
        </PaneHeading>
        <Button
          size="large"
          disabled={anyBusy}
          onClick={() => fileInputRef.current?.click()}
          className="w-full"
        >
          {busy === "import" ? <Spinner size={16} /> : <Upload />}
          {busy === "import" ? "Importing…" : "Import .ora"}
        </Button>
        <AsyncStatus
          state={oraImport.state}
          // The raw engine message ("engine document replaced") means nothing
          // to a person; say what happened instead.
          error={
            oraImport.error &&
            `Couldn't import that .ora file. ${
              isSuperseded(oraImport.error) ? "Another photo was loading at the same time." : oraImport.error
            }`
          }
          processingLabel="Importing…"
          savedLabel={`Imported as a new photo · ${oraLayers} layer${oraLayers === 1 ? "" : "s"}`}
          action={{
            label: "Try again",
            onClick: () => {
              if (lastOraFile.current) void handleImportFile(lastOraFile.current);
            },
          }}
        />
        <input
          ref={fileInputRef}
          type="file"
          accept=".ora"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = ""; // allow re-selecting the same file next time
            if (file) void handleImportFile(file);
          }}
        />
      </div>

      {/* Export */}
      <div className="space-y-3 pt-4 border-t border-theme-sidebar-border">
        <PaneHeading title="Export">
          Export the full project — every layer, with its mask and Color
          Overlay — to OpenRaster (.ora), an open, layered format that opens in
          Krita, GIMP, and other editors. Text and shapes become pixels in the
          file and stay editable here.
        </PaneHeading>
        <Button
          size="large"
          disabled={anyBusy}
          onClick={() => void handleExport()}
          className="w-full"
        >
          {busy === "export" ? <Spinner size={16} /> : <Package />}
          {busy === "export" ? "Exporting…" : "Export as .ora"}
        </Button>
      </div>

      {/* Photoshop (.psd), built in */}
      <div className="space-y-3 pt-4 border-t border-theme-sidebar-border">
        <PaneHeading title="Photoshop (.psd)">
          Open a PSD as a new photo with its layers, or export every layer as a
          PSD. Groups, masks and blend modes come in flattened to plain layers,
          and live text and shapes are exported as pixels.
        </PaneHeading>
        <div className="grid grid-cols-2 gap-2">
          <Button size="large" disabled={anyBusy} onClick={() => psdInputRef.current?.click()}>
            {busy === "psd-import" ? <Spinner size={16} /> : <Upload />}
            {busy === "psd-import" ? "Importing…" : "Import .psd"}
          </Button>
          <Button size="large" disabled={anyBusy} onClick={() => void handlePsdExport()}>
            {busy === "psd-export" ? <Spinner size={16} /> : <Package />}
            {busy === "psd-export" ? "Exporting…" : "Export as .psd"}
          </Button>
        </div>
        <input
          ref={psdInputRef}
          type="file"
          accept={PSD_ACCEPT}
          className="hidden"
          aria-label="Import .psd file"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = ""; // allow re-selecting the same file next time
            if (file) void handlePsdImport(file);
          }}
        />
      </div>

      {/* Plugin formats — one Import / Export pair per active format plugin. */}
      {pluginFormats.length === 0 ? (
        <div className="space-y-2 pt-4 border-t border-theme-sidebar-border">
          <PaneHeading title="More formats">
            Other layered formats come as plugins. Add one in Settings → Plugins
            and its Import and Export buttons appear here.
          </PaneHeading>
          <Button onClick={() => navigateTo({ kind: "settings", tab: "plugins" })}>
            <Puzzle />
            Open Plugins
          </Button>
        </div>
      ) : (
        <>
          {pluginFormats.map((active) => {
            const { format, plugin } = active;
            const importing = pluginBusy === `import:${format.id}`;
            const exporting = pluginBusy === `export:${format.id}`;
            return (
              <div
                key={format.id}
                className="space-y-3 pt-4 border-t border-theme-sidebar-border"
              >
                <PaneHeading title={`${format.label} (${plugin.name} plugin)`}>
                  {format.describe} Open one as a new photo with its layers, or
                  export the full project — every layer — as {format.extension}.
                </PaneHeading>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    size="large"
                    disabled={anyBusy}
                    onClick={() => {
                      const input = pluginInputRef.current;
                      if (!input) return;
                      pendingImportRef.current = active;
                      input.accept = format.accept;
                      input.click();
                    }}
                  >
                    {importing ? <Spinner size={16} /> : <Upload />}
                    {importing ? "Importing…" : `Import ${format.extension}`}
                  </Button>
                  <Button
                    size="large"
                    disabled={anyBusy}
                    onClick={() => void handlePluginExport(active)}
                  >
                    {exporting ? <Spinner size={16} /> : <Package />}
                    {exporting ? "Exporting…" : `Export as ${format.extension}`}
                  </Button>
                </div>
              </div>
            );
          })}
          <input
            ref={pluginInputRef}
            type="file"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = ""; // allow re-selecting the same file next time
              const target = pendingImportRef.current;
              pendingImportRef.current = null;
              if (file && target) void handlePluginImportFile(file, target);
            }}
          />
        </>
      )}
    </div>
  );
}
