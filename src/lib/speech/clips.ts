import type { Accent } from "./accents";
import { sentences } from "./sentences";

/**
 * The natural voices.
 *
 * Everything the app itself can say (the scripted partner's lines, Dot's
 * stories, the samples in Settings) was spoken in advance by a neural voice and
 * saved as a short sound file. So it sounds the same on every device, works
 * without a connection once heard, and nothing is sent anywhere to produce it.
 *
 * `scripts/voices/` makes the files. Changing a line changes its id, so an old
 * recording can never be played for new words: the line falls back to the
 * device's own voice until the scripts have been run again, and a test says so.
 */

/** Who is speaking. Each has one voice in every accent. */
export type VoiceRole = "guide" | "woman" | "woman2" | "man" | "man2" | "girl" | "boy";

/** A short, stable name for one line in one voice (cyrb53, by bryc, public domain). */
export function clipId(role: VoiceRole, text: string): string {
  const source = `${role}|${text.replace(/\s+/g, " ").trim()}`;
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < source.length; i++) {
    const ch = source.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/** Every recording there is in one accent. */
export class ClipBook {
  private readonly ids: ReadonlySet<string>;

  constructor(
    readonly accent: Accent,
    ids: Iterable<string>,
  ) {
    this.ids = new Set(ids);
  }

  /** Where the recording of exactly these words is, if there is one. */
  find(role: VoiceRole, text: string): string | null {
    const id = clipId(role, text);
    return this.ids.has(id) ? `/voice/${this.accent}/${id}.mp3` : null;
  }

  /**
   * The recordings that say this line between them, in order. A line is usually
   * one recording, but "Of course." followed by the last line again is two.
   * Null if any part is missing: half in one voice and half in another is worse
   * than all of it in the plainer one.
   */
  plan(role: VoiceRole, text: string): string[] | null {
    const whole = this.find(role, text);
    if (whole) return [whole];
    const parts = sentences(text);
    const urls: string[] = [];
    let from = 0;
    while (from < parts.length) {
      let found: string | null = null;
      let to = parts.length;
      for (; to > from; to--) {
        found = this.find(role, parts.slice(from, to).join(" "));
        if (found) break;
      }
      if (!found) return null;
      urls.push(found);
      from = to;
    }
    return urls.length > 0 ? urls : null;
  }
}

const load: Record<Accent, () => Promise<{ default: string[] }>> = {
  "en-GB": () => import("./clips/en-GB.json"),
  "en-US": () => import("./clips/en-US.json"),
  "es-ES": () => import("./clips/es-ES.json"),
  "es-419": () => import("./clips/es-419.json"),
  "fr-FR": () => import("./clips/fr-FR.json"),
  "pt-BR": () => import("./clips/pt-BR.json"),
  "it-IT": () => import("./clips/it-IT.json"),
  "de-DE": () => import("./clips/de-DE.json"),
};

const books = new Map<Accent, Promise<ClipBook | null>>();

/** Null if the list couldn't be fetched; the next call tries again. */
export function openClipBook(accent: Accent): Promise<ClipBook | null> {
  const known = books.get(accent);
  if (known) return known;
  const book = load[accent]().then(
    (module) => new ClipBook(accent, module.default),
    () => {
      books.delete(accent);
      return null;
    },
  );
  books.set(accent, book);
  return book;
}

/** Fetch lines that are about to be needed, so each one starts the moment its turn comes. */
export async function prefetchClips(accent: Accent, role: VoiceRole, lines: readonly string[]): Promise<void> {
  const book = await openClipBook(accent);
  if (!book) return;
  const urls = new Set(lines.flatMap((line) => book.plan(role, line) ?? []));
  await Promise.allSettled([...urls].map((url) => fetch(url).then((res) => res.blob())));
}
