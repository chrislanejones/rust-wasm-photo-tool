// The gallery header's "Pair a phone" (ADR-105), beside the Inbox. Behind the
// `pair` Beta. Opens the dialog PairHost holds.
import { Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { usePairStore } from "./pairStore";
import { usePairBeta } from "./usePair";

export function PairButton({ labelClassName, className }: { labelClassName?: string; className?: string }) {
  const t = useT();
  const on = usePairBeta();
  const open = usePairStore((s) => s.setDialogOpen);
  const connected = usePairStore((s) => s.role === "computer" && s.status === "connected");
  if (!on) return null;
  const name = connected ? t("files.pair.button.connected") : t("files.pair.title");
  return (
    <Button size="default" onClick={() => open(true)} title={name} aria-label={name} className={className} data-testid="pair-button">
      <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
      <span className={labelClassName}>{connected ? t("files.pair.button.paired") : t("files.pair.title")}</span>
    </Button>
  );
}
