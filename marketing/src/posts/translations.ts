/* The translated bodies, each its own chunk: a reader of one post in French
 * downloads that one. routes.ts awaits it with the page, like the page's words.
 * The header scenes are the English posts' own (registry.tsx): they say nothing. */
import type { ComponentType } from "react";
import type { Locale } from "../../../shared/i18n/locales";
import { isTranslatedPost, type TranslatedPost } from "./translated";

type Load = () => Promise<{ default: ComponentType }>;

const BODIES: Record<"es" | "fr", Record<TranslatedPost, Load>> = {
  es: {
    "save-the-work-not-the-picture": () => import("./es/save-the-work-not-the-picture"),
    "narrow-windows": () => import("./es/narrow-windows"),
    "warp-the-layer-keep-the-words": () => import("./es/warp-the-layer-keep-the-words"),
    "entropy-is-the-default": () => import("./es/entropy-is-the-default"),
    "offline-by-construction": () => import("./es/offline-by-construction"),
    "engine-in-a-worker": () => import("./es/engine-in-a-worker"),
  },
  fr: {
    "save-the-work-not-the-picture": () => import("./fr/save-the-work-not-the-picture"),
    "narrow-windows": () => import("./fr/narrow-windows"),
    "warp-the-layer-keep-the-words": () => import("./fr/warp-the-layer-keep-the-words"),
    "entropy-is-the-default": () => import("./fr/entropy-is-the-default"),
    "offline-by-construction": () => import("./fr/offline-by-construction"),
    "engine-in-a-worker": () => import("./fr/engine-in-a-worker"),
  },
};

const loaded = new Map<string, ComponentType>();

/** Whether this post has its own body in this language. British readers get the
 *  American one, respelled (British.tsx). */
const own = (at: Locale, slug: string): at is "es" | "fr" => (at === "es" || at === "fr") && isTranslatedPost(slug);

export async function loadPostBody(at: Locale, slug: string): Promise<void> {
  if (!own(at, slug) || loaded.has(`${at}/${slug}`)) return;
  loaded.set(`${at}/${slug}`, (await BODIES[at][slug as TranslatedPost]()).default);
}

export const hasPostBody = (at: Locale, slug: string) => !own(at, slug) || loaded.has(`${at}/${slug}`);

/** The body, once loaded; undefined where the English one is the one to show. */
export const postBody = (at: Locale, slug: string) => loaded.get(`${at}/${slug}`);

/** Its source file, for the build manifest (scripts/prerender.mjs). */
export const postBodySource = (at: Locale, slug: string) => (own(at, slug) ? `src/posts/${at}/${slug}.tsx` : undefined);
