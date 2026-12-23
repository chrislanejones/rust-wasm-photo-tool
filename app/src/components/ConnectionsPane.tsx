import { api } from "../../../convex/_generated/api";
import { useCloudAuth, useCloudMutation, useCloudQuery } from "@/lib/cloud";
import { useUIStore } from "@/stores/useUIStore";
import { useMcpPreview } from "@/hooks/useMcpPreview";
import { PaneHeading } from "@/components/ui/pane-heading";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/sonner";
import { formatDate, t, useT, type MessageKey } from "@/lib/i18n";

const PROMPTS = [
  "account.connections.prompts.account",
  "account.connections.prompts.palette",
  "account.connections.prompts.send",
] as const satisfies readonly MessageKey[];

/** What `toLocaleString` shows: the date and the time to the second. */
const CALL_TIME: Intl.DateTimeFormatOptions = {
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  second: "numeric",
};

async function copy(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(done);
  } catch {
    toast.error(t("account.connections.copyFailed"));
  }
}

function switchHint(online: boolean, offReason: string | null | undefined) {
  if (!online) return "account.connections.switch.offline";
  if (offReason === "browser-only") return "account.connections.switch.wentOff";
  return "account.connections.switch.hint";
}

function ConnectedPane() {
  const t = useT();
  const online = useUIStore((s) => s.onlineFeaturesEnabled);
  const connection = useCloudQuery(api.mcp.connection);
  const calls = useCloudQuery(api.mcp.recentCalls);
  const setEnabled = useCloudMutation(api.mcp.setEnabled);
  const url = connection?.url ?? null;

  return (
    <div className="space-y-5">
      <PaneHeading title={t("account.connections.title")}>{t("account.connections.body")}</PaneHeading>
      <section className="space-y-2">
        <label className="flex items-center gap-2 text-sm">
          <Switch
            checked={connection?.enabled === true}
            disabled={!connection || (!online && !connection.enabled)}
            aria-describedby="mcp-switch-hint"
            onCheckedChange={(enabled) => {
              setEnabled({ enabled }).catch(() => toast.error(t("account.connections.switch.failed")));
            }}
          />
          {t("account.connections.switch.label")}
        </label>
        <p id="mcp-switch-hint" className="text-sm text-text-muted">{t(switchHint(online, connection?.offReason))}</p>
        <p className="text-sm text-text-muted">{t("account.connections.switch.otherDevices")}</p>
      </section>
      <section className="space-y-2">
        <PaneHeading title={t("account.connections.url.title")} />
        {url ? (
          <div className="flex items-center justify-between gap-3 text-sm">
            <code className="break-all">{url}</code>
            <Button onClick={() => copy(url, t("account.connections.url.copied"))}>{t("account.connections.url.copy")}</Button>
          </div>
        ) : (
          <p className="text-sm text-text-muted">{t("account.connections.url.none")}</p>
        )}
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>{t("account.connections.url.claude")}</li>
          <li>{t("account.connections.url.cursor")}</li>
        </ul>
      </section>
      <section className="space-y-2">
        <PaneHeading title={t("account.connections.can.title")} />
        <p className="text-sm">{t("account.connections.can.body")}</p>
        <p className="text-sm text-text-muted">{t("account.connections.can.limits")}</p>
      </section>
      <section className="space-y-2">
        <PaneHeading title={t("account.connections.prompts.title")} />
        {PROMPTS.map((prompt) => (
          <div key={prompt} className="flex items-center justify-between gap-3 text-sm">
            <span>{t(prompt)}</span>
            <Button onClick={() => copy(t(prompt), t("account.connections.prompts.copied"))}>
              {t("account.connections.prompts.copy")}
            </Button>
          </div>
        ))}
      </section>
      <section className="space-y-2">
        <PaneHeading title={t("account.connections.activity.title")} />
        {calls === undefined ? (
          <p role="status" className="text-sm text-text-muted">{t("account.connections.activity.loading")}</p>
        ) : calls.length === 0 ? (
          <p className="text-sm text-text-muted">{t("account.connections.activity.empty")}</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-text-muted">
                <th>{t("account.connections.activity.app")}</th>
                <th>{t("account.connections.activity.tool")}</th>
                <th>{t("account.connections.activity.time")}</th>
                <th>{t("account.connections.activity.result")}</th>
              </tr>
            </thead>
            <tbody>
              {calls.map((c) => (
                <tr key={c.id}>
                  <td className="break-all">{c.app}</td>
                  <td>{c.tool}</td>
                  <td>{formatDate(c.at, CALL_TIME)}</td>
                  <td>{t(c.outcome === "ok" ? "account.connections.activity.ok" : "account.connections.activity.error")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

export function ConnectionsPane() {
  const t = useT();
  const preview = useMcpPreview();
  const { isLoading, isAuthenticated } = useCloudAuth();
  if (!preview) return null;
  if (isLoading) return <p role="status">{t("account.connections.checking")}</p>;
  if (!isAuthenticated) return <p>{t("account.connections.signIn")}</p>;
  return <ConnectedPane />;
}
