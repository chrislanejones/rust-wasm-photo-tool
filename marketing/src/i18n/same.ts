// Lines rightly the same as the English: the same word in that language, a
// brand, a format name. One list per language and page, so "Contact" in French
// can't excuse an untranslated Spanish line. check.ts fails the build on any other.
import type { CopyName } from "./overlays";

const NAMES = ["404.popular.log", "nav.openraster.title", "nav.openraster.menu", "nav.openraster.footer"];
const TRAIL_LOG = ["nav.trail-log.title", "nav.trail-log.menu", "nav.trail-log.footer"];
const BLOG = ["nav.blog.title", "nav.blog.menu", "nav.blog.footer"];

export const MAY_MATCH_ENGLISH: Record<"es" | "fr", Partial<Record<CopyName, readonly string[]>>> = {
  es: {
    site: [...NAMES, ...TRAIL_LOG, ...BLOG, "language.beta"],
    seo: ["/blog.label", "/openraster.label", "/trail-log.label"],
    home: ["print.shrink.chip"],
    features: ["quick.svg", "quick.beta"],
    palette: ["group.blog"],
    formats: ["no", "viewer.percent", "viewer.size.b", "viewer.size.kb", "viewer.size.mb", "blend.color", "said.mode.4", "said.mode.9"],
    faq: [],
    ihorse: ["cell.oraEditors", "others.ora.tab", "others.psd.tab", "percent", "size.b", "size.kb", "size.mb", "object.color", "check.merged"],
    photopea: [],
    pricing: ["tier.demo.name", "tier.pro.name", "tile.pro", "no", "row.background.sub", "row.object.sub", "row.ocr.sub", "cell.mb.100", "cell.gb.5"],
    contact: ["sheet.fig", "sheet.tickets"],
    coming: [],
    tools: [],
    sitemap: ["stage.blog", "sheet.fig"],
    legal: [],
    blog: [],
    toolPages: [],
    architecture: ["fig.head", "strip.fig", "group.events.sub"],
    trail: ["commits", "square.commits"],
    designSystem: [
      "head.token", "inUse.5.tab", "editor.color.kicker", "editor.type.text.5", "editor.outlines.row.2.name", "editor.tokens.kicker",
      "site.color.kicker", "site.sheets.text.10", "site.sheets.text.15", "site.controls.text.5", "band.settingsBodyHeight.regular", "create.ocr.name",
      "create.emoji.name", "batch.logo.name", "async.error.state", "a11y.wCAG21Aa.title",
    ],
  },
  fr: {
    site: [...NAMES, ...TRAIL_LOG, ...BLOG, "language.beta", "header.contact", "header.menu", "header.menu.pages",
      "nav.architecture.title", "nav.architecture.short", "nav.architecture.menu", "nav.architecture.footer", "nav.design-system.short", "nav.design-system.menu", "nav.contact.footer",
      "narration.volume", "narration.untitled"],
    posts: ["tag.design"],
    seo: ["/blog.label", "/openraster.label", "/contact.label", "/architecture.label", "/trail-log.label"],
    about: ["chris.contact"],
    home: ["pause"],
    features: ["quick.svg", "quick.beta", "group.up"],
    palette: ["group.pages", "group.blog"],
    formats: ["questions", "blend.exclusion", "blend.saturation", "said.mode.9"],
    faq: [],
    ihorse: ["questions", "cell.oraEditors", "others.ora.tab", "others.psd.tab", "shape.rectangle", "shape.triangle", "check.manifest", "check.merged"],
    photopea: ["differ.aspect", "questions", "question.number"],
    pricing: ["tier.pro.name", "tile.pro", "row.background.sub", "row.object.sub", "row.ocr.sub", "cell.images.12", "cell.images.24", "cell.images.100"],
    contact: ["topic.question.label", "topic.bug.label", "sheet.fig", "sheet.tickets"],
    coming: ["beta.pause"],
    tools: ["job.count"],
    sitemap: ["stage.formats", "stage.blog", "stage.pages", "sheet.fig", "sheet.pages"],
    legal: ["contact.title"],
    blog: [],
    toolPages: [],
    architecture: ["fig.head", "strip.fig", "store.annotation", "store.perspective", "group.events.sub"],
    trail: ["commits"],
    designSystem: [
      "head.token", "swatch.accent", "swatch.danger", "mark.focus", "versus.accent.name", "siteColor.1.name", "inUse.2.tab", "inUse.5.tab",
      "inUse.8.tab", "editor.color.row.1.name", "editor.color.row.3.name", "editor.type.text.1", "editor.outlines.row.2.name",
      "editor.panelDensity.row.3.name", "editor.theReviewPanel.row.5.name", "editor.access.row.2.name", "editor.tokens.kicker",
      "editor.enhance.row.2.name", "editor.create.row.1.name", "editor.edit.row.1.name", "editor.source.kicker", "site.spacing.row.1.name",
      "site.spacing.row.3.name", "site.sheets.text.10", "site.sheets.text.15", "site.controls.text.5", "panelPart.actions.part",
      "band.settingsBodyHeight.regular", "select.rect.name", "select.ellipse.name", "create.ocr.name", "create.emoji.name", "edit.perspective.name",
      "batch.logo.name", "a11y.wCAG21Aa.title", "category.actions", "category.surfaces",
    ],
  },
};
