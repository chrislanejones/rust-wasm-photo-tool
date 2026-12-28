// One of the Resize & Compress panel's measured sizes: the real byte count of
// an encode, 350 ms after its inputs settle. `key` carries every input, so a
// number is only ever shown for the exact request it answers.
import { useEffect, useState } from "react";
import type { MeasureApply } from "./ResizeSettings";

export function useMeasuredWeight(
  measureApply: MeasureApply | undefined,
  key: string,
  req: Parameters<MeasureApply>[0],
  enabled: boolean,
): { bytes: number | null; failed: boolean } {
  const [done, setDone] = useState<{ key: string; bytes: number | null } | null>(null);
  useEffect(() => {
    if (!enabled || !measureApply) return;
    let alive = true;
    const settle = (bytes: number | null) => {
      if (alive) setDone({ key, bytes });
    };
    const timer = window.setTimeout(() => {
      void measureApply(req).then((m) => settle(m ? m.bytes : null), () => settle(null));
    }, 350);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` carries every input in `req`
  }, [enabled, key, measureApply]);
  const current = done?.key === key ? done : null;
  return { bytes: current?.bytes ?? null, failed: current !== null && current.bytes === null };
}
