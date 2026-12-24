/**
 * Languages.
 *
 * Every word the app says is written in English at the place it is used, and
 * looked up here when someone has chosen another language:
 *
 *   t("Skip to my turn")                     Spanish: "Pasar a mi turno"
 *   t("{name} is speaking.", { name })       Spanish: "{name} está hablando."
 *
 * The dictionaries are the JSON files beside this one. A test checks that each
 * of them covers every string in the code, so a missing translation fails the
 * tests and never reaches someone's screen in the wrong language.
 *
 * This is plain module state, not a hook, so the conversation engine can use it
 * too. The whole page is drawn again when the language changes (see
 * components/language.tsx). The server always speaks English: nothing here may
 * be changed while rendering there, because every visitor shares it.
 */

export type Lang = "en" | "es" | "fr" | "pt" | "it" | "de";

export interface Language {
  id: Lang;
  /** Its own name for itself, which is how people look for it. */
  name: string;
  /** For dates, the page and speech recognition, unless the browser has a closer match. */
  locale: string;
}

export const LANGUAGES: readonly Language[] = [
  { id: "en", name: "English", locale: "en-GB" },
  { id: "es", name: "Español", locale: "es-ES" },
  { id: "fr", name: "Français", locale: "fr-FR" },
  { id: "pt", name: "Português (Brasil)", locale: "pt-BR" },
  { id: "it", name: "Italiano", locale: "it-IT" },
  { id: "de", name: "Deutsch", locale: "de-DE" },
];

export const LANG_IDS: readonly Lang[] = LANGUAGES.map((l) => l.id);

type Dictionary = Readonly<Record<string, string>>;
export type Vars = Readonly<Record<string, string | number>>;

let lang: Lang = "en";
let words: Dictionary | null = null;
const listeners = new Set<() => void>();

const load: Record<Exclude<Lang, "en">, () => Promise<{ default: Dictionary }>> = {
  es: () => import("./es.json"),
  fr: () => import("./fr.json"),
  pt: () => import("./pt.json"),
  it: () => import("./it.json"),
  de: () => import("./de.json"),
};

/** A language's words, for the server, which never switches language itself. English needs none. */
export async function dictionary(id: Lang): Promise<Dictionary | null> {
  return id === "en" ? null : (await load[id]()).default;
}

let latest = 0;

/**
 * Switch the whole app to another language. The current one stays on screen
 * until the new one has arrived. Resolves to false if it could not be fetched.
 */
export async function setLanguage(next: Lang): Promise<boolean> {
  const request = ++latest;
  if (next === lang) return true;
  let found: Dictionary | null;
  try {
    found = await dictionary(next);
  } catch {
    return false;
  }
  // Someone trying several in a row gets the last one they asked for.
  if (request !== latest) return true;
  speak(next, found);
  return true;
}

/** Put a language and its words in place at once. For tests and the voice scripts. */
export function speak(next: Lang, dictionary: Dictionary | null): void {
  lang = next;
  words = dictionary;
  for (const listener of listeners) listener();
}

export function onLanguageChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function currentLanguage(): Lang {
  return lang;
}

/** The first language we have among those the browser asks for, in its order. */
export function guessLanguage(tags: readonly string[] | undefined): Lang {
  for (const tag of tags ?? []) {
    const base = tag.toLowerCase().split("-")[0];
    const match = LANG_IDS.find((id) => id === base);
    if (match) return match;
  }
  return "en";
}

/** The closest tag to how this person writes dates: their browser's own, when it is in the chosen language. */
export function locale(): string {
  const own = typeof navigator === "undefined" ? undefined : navigator.languages?.find((tag) => tag.toLowerCase().split("-")[0] === lang);
  return own ?? LANGUAGES.find((l) => l.id === lang)?.locale ?? "en-GB";
}

export function fill(text: string, vars: Vars): string {
  return text.replace(/\{([A-Za-z]+)\}/g, (whole, key: string) => (key in vars ? String(vars[key]) : whole));
}

/** Say this in the chosen language. `{name}` placeholders are filled from `vars`. */
export function t(source: string, vars?: Vars): string {
  const text = words?.[source] ?? source;
  return vars ? fill(text, vars) : text;
}

/** As `t`, choosing between two sources by how many. Both may use `{n}`. */
export function count(n: number, one: string, many: string, vars?: Vars): string {
  const form = new Intl.PluralRules(lang).select(n) === "one" ? one : many;
  return t(form, { n, ...vars });
}

/** Marks a string that is stored now and translated where it is shown, so the tests can find it. */
export const msg = (source: string): string => source;

/** A label used in the middle of a sentence. German keeps its capitals only for nouns, which labels here avoid. */
export function midSentence(text: string): string {
  // "I" stays "I"; an initialism stays as it is.
  if (/^(I\b|\p{Lu}{2})/u.test(text)) return text;
  return text.charAt(0).toLocaleLowerCase(lang) + text.slice(1);
}
