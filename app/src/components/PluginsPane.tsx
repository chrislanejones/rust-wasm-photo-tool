// Settings → Plugins. The master "Allow plugins" switch, the two ways to add
// a plugin (a file from disk, or a URL), and one row per plugin this device
// has added. What a plugin is, and why nothing is fetched on the app's own
// initiative, is in lib/plugins/types.ts; the switches and why they are per
// device are in lib/plugins/state.ts. This file is the surface.
//
// Changes commit as pressed, like Beta and Sync — no Apply, and no reload:
// the Download dialog's picker and the Import / Export pane subscribe to the
// same store, so a format appears the moment its plugin is on.
import { useId, useRef, useState } from "react";
import { ExternalLink, FileUp, Link2, Power, Puzzle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PaneHeading } from "@/components/ui/pane-heading";
import { RichText } from "@/components/ui/rich-text";
import { Spinner } from "@/components/ui/spinner";
import { ToggleButtonGroup } from "@/components/ui/toggle-button-group";
import { FIELD_TEXT } from "@/lib/styles";
import {
  addPlugin,
  addPluginFromUrl,
  removePlugin,
  retiredPluginNote,
  setPluginOn,
  setPluginsAllowed,
  type InstalledPlugin,
} from "@/lib/plugins";
import { useInstalledPlugins, usePluginOn, usePluginsAllowed } from "@/hooks/usePlugins";
import { MB } from "@/lib/format";
import { useT } from "@/lib/i18n";
import { errorText } from "@/lib/fileText";

/** 4 MB, decimal like the message that names it (#204). */
const MAX_FILE_BYTES = 4 * MB;

function PluginRow({ plugin, allowed }: { plugin: InstalledPlugin; allowed: boolean }) {
  const t = useT();
  const on = usePluginOn(plugin.id);
  const [removing, setRemoving] = useState(false);
  const headingId = useId();
  const adds = plugin.formats
    .map((f) => t("account.plugins.row.format", { extension: f.extension }))
    .join(" · ");
  // The old PSD plugin: PSD is built in now, so this plugin adds nothing.
  const retired = retiredPluginNote(plugin);

  const remove = async () => {
    setRemoving(true);
    try {
      await removePlugin(plugin.id);
      toast.success(t("account.plugins.row.removed", { name: plugin.name }));
    } catch (err) {
      toast.error(err instanceof Error ? errorText(err) : t("account.plugins.row.removeFailed"));
    } finally {
      setRemoving(false);
    }
  };

  return (
    <section
      className={`space-y-2 rounded-lg border border-border bg-bg-elevated p-3 ${allowed ? "" : "opacity-60"}`}
    >
      <PaneHeading
        id={headingId}
        title={
          <span className="flex items-baseline gap-2">
            {plugin.name}
            <span className="font-mono text-2xs font-normal text-text-muted">v{plugin.version}</span>
          </span>
        }
      >
        {plugin.blurb}
      </PaneHeading>
      <p className="pl-1 text-2xs text-text-muted">
        {t("account.plugins.row.adds", { formats: adds })}
        {" · "}
        {plugin.sourceUrl ? (
          <RichText
            text={t("account.plugins.row.fromLink", { url: plugin.sourceUrl })}
            tags={{ url: (url) => <span className="font-mono break-all">{url}</span> }}
          />
        ) : (
          t("account.plugins.row.fromFile")
        )}
        {plugin.homepage && (
          <>
            {" · "}
            <a
              href={plugin.homepage}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-0.5 underline"
            >
              {t("account.plugins.row.homepage")} <ExternalLink aria-hidden className="size-3" />
            </a>
          </>
        )}
      </p>
      {retired && (
        <p className="pl-1 text-xs text-text" data-testid="plugin-retired">
          {retired}
        </p>
      )}
      <ToggleButtonGroup
        fill
        mode="select"
        aria-labelledby={headingId}
        items={[
          {
            key: "on",
            icon: Puzzle,
            label: t("account.switch.on"),
            active: on,
            disabled: !allowed,
            onToggle: () => setPluginOn(plugin.id, true),
          },
          {
            key: "off",
            icon: Puzzle,
            label: t("account.switch.off"),
            active: !on,
            disabled: !allowed,
            onToggle: () => setPluginOn(plugin.id, false),
          },
        ]}
      />
      <Button onClick={() => void remove()} disabled={removing} aria-label={t("account.plugins.row.removeNamed", { name: plugin.name })}>
        {removing ? <Spinner size={16} /> : <Trash2 aria-hidden />}
        {t("account.plugins.row.remove")}
      </Button>
    </section>
  );
}

function AddPlugin() {
  const t = useT();
  const fileRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState<"file" | "url" | null>(null);
  const urlId = useId();

  const report = (added: InstalledPlugin) => {
    const formats = added.formats.map((f) => f.extension).join(", ");
    toast.success(t("account.plugins.add.done", { name: added.name, version: added.version }), {
      description: t("account.plugins.add.doneBody", { formats }),
    });
  };

  const fromFile = async (file: File) => {
    setBusy("file");
    try {
      if (file.size > MAX_FILE_BYTES) throw new Error(t("account.plugins.add.tooLarge"));
      report(await addPlugin(await file.text(), null));
    } catch (err) {
      toast.error(err instanceof Error ? errorText(err) : t("account.plugins.add.failed"));
    } finally {
      setBusy(null);
    }
  };

  const fromUrl = async () => {
    const input = url.trim();
    if (!input) return;
    setBusy("url");
    try {
      report(await addPluginFromUrl(input));
      setUrl("");
    } catch (err) {
      toast.error(err instanceof Error ? errorText(err) : t("account.plugins.add.failed"));
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="space-y-3 rounded-lg border border-border bg-bg-elevated p-3">
      <PaneHeading title={t("account.plugins.add.title")}>{t("account.plugins.add.body")}</PaneHeading>
      <Button
        size="large"
        className="w-full"
        disabled={busy !== null}
        onClick={() => fileRef.current?.click()}
      >
        {busy === "file" ? <Spinner size={16} /> : <FileUp aria-hidden />}
        {t(busy === "file" ? "account.plugins.add.adding" : "account.plugins.add.file")}
      </Button>
      <input
        ref={fileRef}
        type="file"
        accept=".js,.mjs,text/javascript,application/javascript"
        className="hidden"
        aria-label={t("account.plugins.add.fileInput")}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ""; // allow re-selecting the same file next time
          if (file) void fromFile(file);
        }}
      />
      <div className="space-y-2">
        <label htmlFor={urlId} className="text-xs font-semibold text-text-muted">
          {t("account.plugins.add.linkLabel")}
        </label>
        <div className="flex items-center gap-2">
          <input
            id={urlId}
            type="url"
            inputMode="url"
            value={url}
            placeholder="https://…/image-horse-psd.plugin.js"
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void fromUrl();
              }
            }}
            spellCheck={false}
            autoComplete="off"
            disabled={busy !== null}
            className={`${FIELD_TEXT} min-w-0 flex-1`}
          />
          <Button onClick={() => void fromUrl()} disabled={busy !== null || !url.trim()}>
            {busy === "url" ? <Spinner size={16} /> : <Link2 aria-hidden />}
            {t("account.plugins.add.link")}
          </Button>
        </div>
      </div>
    </section>
  );
}

export function PluginsPane() {
  const t = useT();
  const allowed = usePluginsAllowed();
  const installed = useInstalledPlugins();
  const masterId = useId();
  return (
    <div className="space-y-4">
      <PaneHeading title={t("account.plugins.title")}>{t("account.plugins.body")}</PaneHeading>

      <section className="space-y-2 rounded-lg border border-border bg-bg-elevated p-3">
        <PaneHeading id={masterId} title={t("account.plugins.allow.title")}>
          {t("account.plugins.allow.body")}
        </PaneHeading>
        <ToggleButtonGroup
          fill
          mode="select"
          aria-labelledby={masterId}
          items={[
            {
              key: "on",
              icon: Power,
              label: t("account.switch.on"),
              active: allowed,
              onToggle: () => setPluginsAllowed(true),
            },
            {
              key: "off",
              icon: Power,
              label: t("account.switch.off"),
              active: !allowed,
              onToggle: () => setPluginsAllowed(false),
            },
          ]}
        />
      </section>

      <AddPlugin />

      <PaneHeading title={t("account.plugins.yours.title")} className="pt-2">
        {t(
          installed.length === 0
            ? "account.plugins.yours.empty"
            : allowed
              ? "account.plugins.yours.allowed"
              : "account.plugins.yours.blocked",
        )}
      </PaneHeading>

      {installed.map((p) => (
        <PluginRow key={p.id} plugin={p} allowed={allowed} />
      ))}

      <p className="text-2xs leading-relaxed text-text-muted">
        {t("account.plugins.note")}
      </p>
    </div>
  );
}
