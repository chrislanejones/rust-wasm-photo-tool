// Search text. On the Spanish and French pages accents don't count: "galeria"
// finds "galería". The English pages match exactly what they always did.
import { locale } from "./locale";

/** Whether this page is in another language, so English on it needs `lang="en"`. */
export const notEnglish = () => locale() === "es" || locale() === "fr";

export function fold(text: string): string {
  const lower = text.toLowerCase();
  return notEnglish() ? lower.normalize("NFD").replace(/\p{M}/gu, "").replace(/’/g, "'") : lower;
}
