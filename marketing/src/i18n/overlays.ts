// Where each page's dictionaries are. Fetched one language at a time; the
// English is imported by the page itself.
import type { Locale } from "../../../shared/i18n/locales";

export type TranslatedLocale = Exclude<Locale, "en-US">;
export type CopyName =
  | "site"
  | "seo"
  | "palette"
  | "home"
  | "features"
  | "featureCards"
  | "featureNotes"
  | "pricing"
  | "about"
  | "contact"
  | "tools"
  | "formats"
  | "faq"
  | "ihorse"
  | "photopea"
  | "coming"
  | "comingItems"
  | "sitemap"
  | "legal"
  | "blog"
  | "posts"
  | "post"
  | "toolPages"
  | "architecture"
  | "trail"
  | "designSystem";

type Load = () => Promise<{ default: unknown }>;

export const OVERLAYS: Record<TranslatedLocale, Record<CopyName, Load>> = {
  "en-GB": {
    site: () => import("./en-GB/site"),
    seo: () => import("./en-GB/seo"),
    palette: () => import("./en-GB/palette"),
    home: () => import("./en-GB/home"),
    features: () => import("./en-GB/features"),
    featureCards: () => import("./en-GB/featureCards"),
    featureNotes: () => import("./en-GB/featureNotes"),
    pricing: () => import("./en-GB/pricing"),
    about: () => import("./en-GB/about"),
    contact: () => import("./en-GB/contact"),
    tools: () => import("./en-GB/tools"),
    formats: () => import("./en-GB/formats"),
    faq: () => import("./en-GB/faq"),
    ihorse: () => import("./en-GB/ihorse"),
    photopea: () => import("./en-GB/photopea"),
    coming: () => import("./en-GB/coming"),
    comingItems: () => import("./en-GB/comingItems"),
    sitemap: () => import("./en-GB/sitemap"),
    legal: () => import("./en-GB/legal"),
    blog: () => import("./en-GB/blog"),
    posts: () => import("./en-GB/posts"),
    post: () => import("./en-GB/post"),
    toolPages: () => import("./en-GB/toolPages"),
    architecture: () => import("./en-GB/architecture"),
    trail: () => import("./en-GB/trail"),
    designSystem: () => import("./en-GB/designSystem"),
  },
  es: {
    site: () => import("./es/site"),
    seo: () => import("./es/seo"),
    palette: () => import("./es/palette"),
    home: () => import("./es/home"),
    features: () => import("./es/features"),
    featureCards: () => import("./es/featureCards"),
    featureNotes: () => import("./es/featureNotes"),
    pricing: () => import("./es/pricing"),
    about: () => import("./es/about"),
    contact: () => import("./es/contact"),
    tools: () => import("./es/tools"),
    formats: () => import("./es/formats"),
    faq: () => import("./es/faq"),
    ihorse: () => import("./es/ihorse"),
    photopea: () => import("./es/photopea"),
    coming: () => import("./es/coming"),
    comingItems: () => import("./es/comingItems"),
    sitemap: () => import("./es/sitemap"),
    legal: () => import("./es/legal"),
    blog: () => import("./es/blog"),
    posts: () => import("./es/posts"),
    post: () => import("./es/post"),
    toolPages: () => import("./es/toolPages"),
    architecture: () => import("./es/architecture"),
    trail: () => import("./es/trail"),
    designSystem: () => import("./es/designSystem"),
  },
  fr: {
    site: () => import("./fr/site"),
    seo: () => import("./fr/seo"),
    palette: () => import("./fr/palette"),
    home: () => import("./fr/home"),
    features: () => import("./fr/features"),
    featureCards: () => import("./fr/featureCards"),
    featureNotes: () => import("./fr/featureNotes"),
    pricing: () => import("./fr/pricing"),
    about: () => import("./fr/about"),
    contact: () => import("./fr/contact"),
    tools: () => import("./fr/tools"),
    formats: () => import("./fr/formats"),
    faq: () => import("./fr/faq"),
    ihorse: () => import("./fr/ihorse"),
    photopea: () => import("./fr/photopea"),
    coming: () => import("./fr/coming"),
    comingItems: () => import("./fr/comingItems"),
    sitemap: () => import("./fr/sitemap"),
    legal: () => import("./fr/legal"),
    blog: () => import("./fr/blog"),
    posts: () => import("./fr/posts"),
    post: () => import("./fr/post"),
    toolPages: () => import("./fr/toolPages"),
    architecture: () => import("./fr/architecture"),
    trail: () => import("./fr/trail"),
    designSystem: () => import("./fr/designSystem"),
  },
};
