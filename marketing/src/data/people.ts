/* Who works on Image Horse. Their words are in i18n/en-US/about.ts, read as
 * they are shown; what is the same in every language is here. */
import { about } from "../i18n/en-US/about";
import { words } from "../i18n/words";

export interface Person {
  /** Stable id, used as the React key and the row's anchor. */
  id: string;
  name: string;
  /** One line under the name. Not a job title if a job title says nothing. */
  readonly role: string;
  image: string;
  readonly imageAlt: string;
  /** Intrinsic size, so the row reserves its space and nothing reflows. */
  width: number;
  height: number;
  /** Paragraphs. An `<a>` in one goes to `bioLink`. */
  readonly bio: string[];
  bioLink?: string;
  /** The name in its own script, set beside the Latin one in the heading. */
  nameNative?: string;
  /** Site-relative hrefs ("/contact") are router links; the rest open off-site. */
  links?: { readonly label: string; href: string }[];
}

export const PEOPLE: Person[] = [
  {
    id: "chris",
    name: "Chris Lane Jones",
    get role() {
      return words(about)("chris.role");
    },
    image: "/chris-and-theo-renderatl.webp",
    // A photo of two people needs both named — "Chris and a friend" tells a
    // screen-reader user less than the sighted reader gets from the caption
    // they can see on the badges.
    get imageAlt() {
      return words(about)("chris.alt");
    },
    width: 256,
    height: 256,
    get bio() {
      const t = words(about);
      return [t("chris.1"), t("chris.2"), t("chris.3")];
    },
    links: [
      { label: "chrislanejones.com", href: "https://www.chrislanejones.com" },
      { label: "GitHub", href: "https://github.com/chrislanejones" },
      {
        get label() {
          return words(about)("chris.contact");
        },
        href: "/contact",
      },
    ],
  },
  {
    id: "naji",
    name: "Naji",
    nameNative: "ناجي",
    get role() {
      return words(about)("naji.role");
    },
    image: "/naji-the-horse.webp",
    get imageAlt() {
      return words(about)("naji.alt");
    },
    width: 578,
    height: 778,
    /* ناجي sits in the heading (`nameNative`) rather than in the first
       sentence: the name is the Arabic, and the heading is where a name goes. */
    get bio() {
      const t = words(about);
      return [t("naji.1"), t("naji.2"), t("naji.3"), t("naji.4")];
    },
    bioLink: "https://heavensraysministries.com/",
  },
];
