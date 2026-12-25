// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { showLanguage } from "@/lib/i18n";
import { GalleryCount } from "./GalleryCount";
import type { PhotoNavState } from "./usePhotoNav";

afterEach(() => act(() => showLanguage("en-US")));

it("names the gallery total and cap separately from the active-photo position", () => {
  render(<TooltipProvider><GalleryCount selectionActive={false} selectedCount={0} total={12} maxPhotos={12} /></TooltipProvider>);
  expect(screen.getByRole('heading').textContent).toBe('12photos·12max');
});
it("uses singular photo and allows an uncapped gallery", () => {
  render(<GalleryCount selectionActive={false} selectedCount={0} total={1} />);
  expect(screen.getByRole('heading').textContent).toBe('1photo');
});
it("keeps the selected subset readable", () => {
  render(<GalleryCount selectionActive selectedCount={3} total={12} />);
  expect(screen.getByRole('heading').textContent).toBe('Selected:3of12');
});

const inBar = { placement: { mode: "bar" }, index: 4, total: 9, held: null, step: () => {} } as unknown as PhotoNavState;
it.each([
  ["en-US", "Photo navigation"],
  ["es", "Navegación entre fotos"],
  ["fr", "Navigation entre les photos"],
] as const)("names the arrows in the bar in %s", async (language, name) => {
  await act(() => showLanguage(language));
  render(<TooltipProvider><GalleryCount selectionActive={false} selectedCount={0} total={9} nav={inBar} /></TooltipProvider>);
  expect(screen.getByRole("group", { name })).toBe(screen.getByTestId("photo-nav-bar"));
});
