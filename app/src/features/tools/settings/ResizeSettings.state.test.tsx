// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ResizeSettings } from "./ResizeSettings";
vi.mock('@/lib/encodeSupport', () => ({ canEncode: async () => false }));
const weightMock = vi.hoisted(() => ({ value: null as null | { projectedBytes: number; limitBytes: number; pass: boolean; gainPercent: number } }));
vi.mock('@/lib/webPerf', () => ({ getImageWeight: async () => weightMock.value, googleImageLimitBytes: () => 20_000 }));
const props = () => ({ disabled: false, imageWidth: 256, imageHeight: 256, currentByteSize: 4000, originalByteSize: 4000, activePhotoId: 'A', quality: 60, appliedQuality: 75, onQualityChange: vi.fn(), onQualityCommit: vi.fn(), onResize: vi.fn(), onResizeOnly: vi.fn(), exportFormat: 'webp' as const, onExportFormatChange: vi.fn(), compressProgress: { completed: 0, total: 0 } });
afterEach(() => {
  vi.useRealTimers();
  weightMock.value = null;
});
it('Reset restores the committed quality and follows undo, even on the same photo', async () => {
  const p = props();
  const h = render(<ResizeSettings {...p} />, { wrapper: TooltipProvider });
  fireEvent.click(screen.getByRole('button', { name: 'Reset Quality', exact: true }));
  expect(p.onQualityChange).toHaveBeenLastCalledWith(75);
  h.rerender(<ResizeSettings {...p} appliedQuality={90} />);
  fireEvent.click(screen.getByRole('button', { name: 'Reset Quality', exact: true }));
  expect(p.onQualityChange).toHaveBeenLastCalledWith(90);
  await act(async () => {});
});
it('does not measure the outgoing document while controls are disabled', async () => {
  vi.useFakeTimers();
  const measureApply = vi.fn(async () => ({ bytes: 1200, kept: false }));
  render(<ResizeSettings {...props()} disabled measureApply={measureApply} />, { wrapper: TooltipProvider });
  await act(async () => { await vi.advanceTimersByTimeAsync(500); });
  expect(measureApply).not.toHaveBeenCalled();
});

// The two one-click buttons (12-01-2026, were the ⚡ Auto pair). Since
// 12-09-2026 (UI Refinement Day 1) they are one side-by-side pair under the
// PageSpeed readout instead of two icons on the Scale and Quality rows: the
// words "Resize Image" / "Compress Image" on screen, the full "…, applied
// now" as the name. Both apply at once; neither waits for Apply.
const width = () => (screen.getByRole('spinbutton', { name: /width/i }) as HTMLInputElement).value;
const height = () => (screen.getByRole('spinbutton', { name: /height/i }) as HTMLInputElement).value;
/** The parent's part: the quality draft lives above the panel, so a pick
 *  comes back as the `quality` prop. `onResize` reports the quality it ran
 *  at, which is the value in the render that called it. */
function Harness(p: ReturnType<typeof props> & Partial<Parameters<typeof ResizeSettings>[0]> & { ranAt: (q: number) => void }) {
  const [q, setQ] = useState(p.quality);
  return (
    <ResizeSettings
      {...p}
      quality={q}
      onQualityChange={(v) => {
        p.onQualityChange(v);
        setQ(v);
      }}
      onResize={(w, h, f) => {
        p.ranAt(q);
        return p.onResize(w, h, f);
      }}
    />
  );
}
it('Resize Image and Compress Image are one labelled pair, each once, and say they apply now', async () => {
  render(<ResizeSettings {...props()} imageWidth={5000} imageHeight={2500} />, { wrapper: TooltipProvider });
  const resize = screen.getAllByRole('button', { name: /^Resize Image/ });
  const compress = screen.getAllByRole('button', { name: /^Compress Image/ });
  expect(resize).toHaveLength(1);
  expect(compress).toHaveLength(1);
  expect(resize[0].textContent).toBe('Resize Image');
  expect(compress[0].textContent).toBe('Compress Image');
  expect(resize[0].getAttribute('aria-label')).toMatch(/applied now$/);
  expect(compress[0].getAttribute('aria-label')).toMatch(/applied now$/);
  // Side by side, and no longer duplicated as row icons.
  expect(resize[0].parentElement).toBe(compress[0].parentElement);
  expect(document.querySelectorAll('[data-slot="action"]')).toHaveLength(0);
  expect(screen.queryAllByRole('button', { name: /^Auto compress/ })).toHaveLength(0);
  expect(document.querySelector('.lucide-zap')).toBeNull();
  await act(async () => {});
});
it('Resize Image fits a big photo within 2500 px and applies it at once, size only', async () => {
  const p = props();
  render(<ResizeSettings {...p} imageWidth={5000} imageHeight={2500} />, { wrapper: TooltipProvider });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: /^Resize Image/ }));
  });
  expect([width(), height()]).toEqual(['2500', '1250']);
  expect(p.onResizeOnly).toHaveBeenCalledWith(2500, 1250, 3);
  expect(p.onResize).not.toHaveBeenCalled();
  expect(p.onQualityChange).not.toHaveBeenCalled();
});
it('Resize Image is off when the photo already fits', async () => {
  render(<ResizeSettings {...props()} />, { wrapper: TooltipProvider });
  expect((screen.getByRole('button', { name: /^Resize Image/ }) as HTMLButtonElement).disabled).toBe(true);
  await act(async () => {});
});
it('Compress Image fits 2500 px, steps quality down from 75 to the first that passes, and applies both at that quality', async () => {
  const p = props();
  const ranAt = vi.fn();
  const measureApply = vi.fn(async (r: { quality: number; w: number; h: number }) => ({ bytes: r.quality > 65 ? 50_000 : 10_000, kept: false }));
  render(<Harness {...p} ranAt={ranAt} imageWidth={5000} imageHeight={2500} measureApply={measureApply} />, { wrapper: TooltipProvider });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: /^Compress Image/ }));
  });
  await act(async () => {});
  expect([width(), height()]).toEqual(['2500', '1250']);
  const autoCalls = measureApply.mock.calls.map(([r]) => r).filter((r) => r.w === 2500 && r.h === 1250);
  expect(autoCalls.map((r) => r.quality).slice(0, 3)).toEqual([75, 70, 65]);
  expect(p.onQualityChange).toHaveBeenLastCalledWith(65);
  expect(p.onResize).toHaveBeenCalledTimes(1);
  expect(p.onResize).toHaveBeenCalledWith(2500, 1250, 3);
  expect(ranAt).toHaveBeenCalledWith(65);
});
it('Compress Image on PNG applies only the size: quality changes nothing there', async () => {
  const p = props();
  const measureApply = vi.fn(async () => ({ bytes: 1, kept: false }));
  render(<ResizeSettings {...p} imageWidth={3000} imageHeight={3000} exportFormat="png" measureApply={measureApply} />, { wrapper: TooltipProvider });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: /^Compress Image/ }));
  });
  expect([width(), height()]).toEqual(['2500', '2500']);
  expect(p.onResizeOnly).toHaveBeenCalledWith(2500, 2500, 3);
  expect(p.onQualityChange).not.toHaveBeenCalled();
});

// PNG Compress (10-27 leftover, fixed 11-23-2026). Below Quality 100 a PNG is
// color-reduced, and how much that saves depends on the picture (a logo
// shrinks a lot, a photo hardly), so the formula's "≈" can only be the
// LOSSLESS size, and it showed for the ~350 ms before the measurement landed.
// Now the readout is a skeleton until the measured number is in.
describe('PNG below Quality 100: no lossless estimate before the measurement', () => {
  const lossless = { projectedBytes: 90_000, limitBytes: 20_000, pass: false, gainPercent: -50 };
  const readout = () => screen.getByTestId('image-weight');
  it('shows a skeleton, never "≈ 88 KB", until the measured size lands', async () => {
    vi.useFakeTimers();
    weightMock.value = lossless;
    let land!: (m: { bytes: number; kept: boolean }) => void;
    const measureApply = vi.fn(() => new Promise<{ bytes: number; kept: boolean }>((r) => (land = r)));
    render(<ResizeSettings {...props()} exportFormat="png" quality={60} measureApply={measureApply} />, { wrapper: TooltipProvider });
    await act(async () => {});
    expect(readout().textContent).not.toMatch(/≈/);
    expect(readout().textContent).not.toMatch(/88 KB/);
    expect(readout().querySelector('[aria-busy="true"]')).not.toBeNull();
    await act(async () => { await vi.advanceTimersByTimeAsync(400); });
    expect(measureApply).toHaveBeenCalled();
    expect(readout().textContent).not.toMatch(/≈/);
    await act(async () => { land({ bytes: 12_000, kept: false }); });
    expect(readout().textContent).toMatch(/^Image weight12 KB \/ 20 KB · Pass/);
    expect(readout().querySelector('[aria-busy="true"]')).toBeNull();
  });
  it('falls back to the "≈" estimate when the measurement fails, so it never waits forever', async () => {
    vi.useFakeTimers();
    weightMock.value = lossless;
    const measureApply = vi.fn(async () => { throw new Error('encode failed'); });
    render(<ResizeSettings {...props()} exportFormat="png" quality={60} measureApply={measureApply} />, { wrapper: TooltipProvider });
    await act(async () => { await vi.advanceTimersByTimeAsync(400); });
    expect(readout().textContent).toMatch(/≈ /);
  });
  it('keeps the "≈" estimate for a lossless PNG (Quality 100): there it is the right number', async () => {
    weightMock.value = lossless;
    render(<ResizeSettings {...props()} exportFormat="png" quality={100} appliedQuality={100} measureApply={vi.fn(() => new Promise<never>(() => {}))} />, { wrapper: TooltipProvider });
    await act(async () => {});
    expect(readout().textContent).toMatch(/≈ /);
  });
  it('keeps the "≈" estimate for WebP: its formula follows quality', async () => {
    weightMock.value = { ...lossless, projectedBytes: 9_000, pass: true };
    render(<ResizeSettings {...props()} exportFormat="webp" quality={60} measureApply={vi.fn(() => new Promise<never>(() => {}))} />, { wrapper: TooltipProvider });
    await act(async () => {});
    expect(readout().textContent).toMatch(/≈ /);
  });
});

// UI Refinement Day 1 (12-09-2026): the compact panel.
/** The section's own toggle (its lightbulb is also "Method & presets …"). */
const sectionToggle = () =>
  screen.getAllByRole('button', { name: /^Method & presets/ }).find((b) => b.hasAttribute('aria-expanded'))!;
describe('compact Resize & Compress', () => {
  it('keeps Method in ONE collapsed section that names the method while shut, and closing it resets nothing', async () => {
    render(<ResizeSettings {...props()} imageWidth={5000} imageHeight={2500} />, { wrapper: TooltipProvider });
    const toggle = sectionToggle();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.textContent).toMatch(/Lanczos3$/);
    fireEvent.click(toggle);
    fireEvent.change(screen.getByLabelText('Method'), { target: { value: 'nearest' } });
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.textContent).toMatch(/Nearest$/);
    await act(async () => {});
  });
  it('the one-click resize uses the method picked in the closed section', async () => {
    const p = props();
    render(<ResizeSettings {...p} imageWidth={5000} imageHeight={2500} />, { wrapper: TooltipProvider });
    fireEvent.click(sectionToggle());
    fireEvent.change(screen.getByLabelText('Method'), { target: { value: 'catmull-rom' } });
    fireEvent.click(sectionToggle());
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^Resize Image/ }));
    });
    expect(p.onResizeOnly).toHaveBeenCalledWith(2500, 1250, 2);
  });
  it('the presets live in the section and still set the values', async () => {
    const p = props();
    render(<ResizeSettings {...p} />, { wrapper: TooltipProvider });
    fireEvent.click(sectionToggle());
    fireEvent.click(screen.getByRole('radio', { name: 'Quality 90%' }));
    expect(p.onQualityChange).toHaveBeenLastCalledWith(90);
    fireEvent.click(screen.getByRole('radio', { name: 'Scale 50%' }));
    expect(width()).toBe('128');
    await act(async () => {});
  });
  it('Quality takes a typed 100, past the track\'s last preset, and nothing applies until Apply', async () => {
    const p = props();
    render(<ResizeSettings {...p} />, { wrapper: TooltipProvider });
    const box = screen.getByRole('spinbutton', { name: 'Quality value' });
    fireEvent.focus(box);
    fireEvent.change(box, { target: { value: '100' } });
    fireEvent.keyDown(box, { key: 'Enter' });
    expect(p.onQualityChange).toHaveBeenLastCalledWith(100);
    expect(p.onResize).not.toHaveBeenCalled();
    expect(p.onResizeOnly).not.toHaveBeenCalled();
    await act(async () => {});
  });
  it('width and height keep their names in the one-line W / H row', async () => {
    render(<ResizeSettings {...props()} />, { wrapper: TooltipProvider });
    expect(screen.getByLabelText('width')).toBeTruthy();
    expect(screen.getByLabelText('height')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Lock aspect ratio' }).getAttribute('aria-pressed')).toBe('true');
    await act(async () => {});
  });
  it('shows ONE meter and says Pass / Over and the saving in words', async () => {
    weightMock.value = { projectedBytes: 12_000, limitBytes: 20_000, pass: true, gainPercent: 0 };
    render(<ResizeSettings {...props()} />, { wrapper: TooltipProvider });
    await act(async () => {});
    const readout = screen.getByTestId('image-weight');
    expect(readout.querySelectorAll('[role="img"]')).toHaveLength(1);
    expect(readout.textContent).toMatch(/Pass/);
    expect(readout.textContent).toMatch(/Than upload.*% (smaller|bigger)/);
  });
});
