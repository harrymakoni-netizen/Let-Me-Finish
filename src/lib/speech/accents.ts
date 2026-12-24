import { msg, type Lang } from "../i18n";

/** The accents the natural voices come in. Most languages have one; English and Spanish have two. */
export type Accent = "en-GB" | "en-US" | "es-ES" | "es-419" | "fr-FR" | "pt-BR" | "it-IT" | "de-DE";

export const ACCENTS_FOR: Record<Lang, readonly [Accent, ...Accent[]]> = {
  en: ["en-GB", "en-US"],
  es: ["es-ES", "es-419"],
  fr: ["fr-FR"],
  pt: ["pt-BR"],
  it: ["it-IT"],
  de: ["de-DE"],
};

export const ACCENTS: readonly Accent[] = Object.values(ACCENTS_FOR).flat();

/** What each is called, where there is more than one to choose from. */
export const ACCENT_NAMES: Partial<Record<Accent, string>> = {
  "en-GB": msg("British"),
  "en-US": msg("American"),
  "es-ES": msg("Spain"),
  "es-419": msg("Latin America"),
};

/** The accent to use: the one they chose, if it belongs to this language, or the nearest to their browser's. */
export function accentFor(lang: Lang, chosen: Accent | null, browser: readonly string[] = []): Accent {
  const options = ACCENTS_FOR[lang];
  if (chosen && options.includes(chosen)) return chosen;
  const country = browser.find((tag) => tag.toLowerCase().split("-")[0] === lang)?.split("-")[1]?.toUpperCase();
  if (lang === "en" && (country === "US" || country === "CA")) return "en-US";
  // Spanish without a country is far more often from the Americas than from Spain.
  if (lang === "es" && country !== "ES" && browser.some((tag) => tag.toLowerCase().startsWith("es"))) return "es-419";
  return options[0];
}
