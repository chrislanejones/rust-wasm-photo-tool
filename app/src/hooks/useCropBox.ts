// What the rest of the app may know of the Crop tool's drawn rectangle.
import { useEffect, useRef } from "react";
import { registerCropBox } from "@/lib/photoGeometry";
import { useToolStore } from "@/stores/useToolStore";

export function useCropBox(hasBox: boolean, clear: () => void, apply: () => Promise<void>) {
  // Publish only WHETHER a crop rectangle exists, for the panel's Apply Crop.
  // The Enter shortcut is already gated on the same condition (`hasCropSelection`
  // in useKeyboardShortcuts); the button was not, so it clicked through to
  // `applyCrop`'s early return and did nothing, silently (QC §3, 09-22).
  useEffect(() => {
    useToolStore.setState({ cropSelectionActive: hasBox });
  }, [hasBox]);

  const latest = useRef({ clear, apply });
  useEffect(() => {
    latest.current = { clear, apply };
  });
  useEffect(() => registerCropBox({ clear: () => latest.current.clear(), apply: () => latest.current.apply() }), []);
}
