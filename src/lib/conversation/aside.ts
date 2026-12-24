import type { Lang } from "../i18n";

/**
 * How the partner says it has stopped being the character: for safety, or for
 * something a practice partner can't do. The AI partner is told to begin with
 * exactly these words, so the app can tell and show the reply differently.
 */
export const ASIDE_PREFIX = "Stepping out of the scene for a moment:";

export const ASIDES: Record<Lang, string> = {
  en: ASIDE_PREFIX,
  es: "Salgo un momento de la escena:",
  fr: "Je sors un instant de la scène :",
  pt: "Saindo da cena por um momento:",
  it: "Esco un attimo dalla scena:",
  de: "Ich trete kurz aus der Szene heraus:",
};

const all = Object.values(ASIDES);

/** In any language: a saved conversation may be older than the language someone uses now. */
export function isAside(text: string): boolean {
  return all.some((prefix) => text.startsWith(prefix));
}

/** The reply without its opening words, for places that already show it as an aside. */
export function withoutAside(text: string): string {
  const prefix = all.find((p) => text.startsWith(p));
  const rest = prefix ? text.slice(prefix.length).trim() : text;
  return rest.charAt(0).toUpperCase() + rest.slice(1);
}
