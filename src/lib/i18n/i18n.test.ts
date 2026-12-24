import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { ALL_SCENARIOS, CUSTOM_LINES } from "../content/scenarios";
import { ASIDES, isAside, withoutAside } from "../conversation/aside";
import { CLINICAL_REPLY, COMMON_LINES } from "../conversation/scripted";
import { CRISIS_REPLY, DECLINED_REPLY, NEUTRAL_LINE, brokenRule, suggestsCrisis } from "../safety/screen";
import { TERM_KEYS } from "../terms";
import { count, dictionary, guessLanguage, LANG_IDS, midSentence, speak, t, type Lang } from ".";
import { catalogue, placeholders, tags } from "./catalogue";
import de from "./de.json";
import es from "./es.json";
import fr from "./fr.json";
import it_ from "./it.json";
import pt from "./pt.json";

const DICTIONARIES: Record<Exclude<Lang, "en">, Record<string, string>> = { es, fr, pt, it: it_, de };
const ALL = catalogue(fileURLToPath(new URL("../..", import.meta.url)));
const SOURCES = ALL.map((entry) => entry.text);

/** Everything a partner can say without the AI. The first hello may say there's no rush: it is explaining the app. */
const PARTNER_LINES = [
  ...ALL_SCENARIOS.flatMap((s) => [s.id === "first-hello" ? undefined : s.opener, ...s.beats, s.closing]),
  CUSTOM_LINES.opener,
  ...CUSTOM_LINES.beats,
  CUSTOM_LINES.closing,
  COMMON_LINES.again,
  COMMON_LINES.acknowledgement,
  ...COMMON_LINES.after,
  NEUTRAL_LINE,
]
  .flat()
  .filter((line): line is string => Boolean(line));

/** The other languages have one usual word for stammering, so these may be written out. */
const withoutTerms = (names: string[]) => names.filter((name) => !TERM_KEYS.includes(name));

describe.each(Object.entries(DICTIONARIES))("the translation into %s", (lang, words) => {
  it("has every string the app can show, and no others", () => {
    expect(SOURCES.filter((source) => !words[source]?.trim())).toEqual([]);
    expect(Object.keys(words).filter((source) => !SOURCES.includes(source))).toEqual([]);
  });

  it("keeps every placeholder and tag", () => {
    const wrong = SOURCES.filter(
      (source) =>
        withoutTerms(placeholders(words[source])).join() !== withoutTerms(placeholders(source)).join() ||
        placeholders(words[source]).some((name) => !placeholders(source).includes(name)) ||
        tags(words[source]).join() !== tags(source).join(),
    );
    expect(wrong).toEqual([]);
  });

  it("is typeset properly", () => {
    const wrong = SOURCES.filter((source) => {
      const text = words[source];
      return text !== text.trim() || / {2}|["']|\.\.\./.test(text) || /[.!?…]$/.test(source) !== /[.!?…]$/.test(text.replace(/[»“”]$/, ""));
    });
    // Quotations end where each language puts its full stop, inside the marks or after them.
    expect(wrong.filter((source) => !/[“”]/.test(source))).toEqual([]);
  });

  it("names the button people press exactly as the button does", () => {
    const button = words["I’m finished"];
    const wrong = SOURCES.filter((source) => source.includes("“I’m finished”") && !words[source].includes(button));
    expect(wrong).toEqual([]);
  });

  it("calls each character by the same name everywhere", () => {
    const wrong = [];
    for (const name of new Set(ALL_SCENARIOS.flatMap((s) => s.name ?? []))) {
      const known = words[name].toLowerCase().split(" ").at(-1)!;
      const mentions = new RegExp(`(?<![\\p{L}])${name}(?![\\p{L}])`, "u");
      wrong.push(...SOURCES.filter((source) => mentions.test(source) && !words[source].toLowerCase().includes(known)));
    }
    expect(wrong).toEqual([]);
  });

  it("begins every aside with the words the app looks for", () => {
    for (const reply of [CLINICAL_REPLY, CRISIS_REPLY, DECLINED_REPLY]) {
      expect(words[reply].startsWith(`${ASIDES[lang as Lang]} `), words[reply]).toBe(true);
      expect(isAside(words[reply])).toBe(true);
      expect(withoutAside(words[reply])).toMatch(/^\p{Lu}/u);
    }
  });

  it("never has a partner hurry someone, comment on their speech or sound like a crisis", () => {
    const broken = PARTNER_LINES.map((line) => words[line]).filter((line) => brokenRule(line) !== null || suggestsCrisis(line));
    expect(broken).toEqual([]);
  });

  it("is what the server uses to name a character", async () => {
    expect((await dictionary(lang as Lang))?.["Sam"]).toBe(words["Sam"]);
  });
});

describe("speaking a language", () => {
  it("has a dictionary for every language but English", async () => {
    expect(Object.keys(DICTIONARIES).sort()).toEqual(LANG_IDS.filter((id) => id !== "en").sort());
    expect(await dictionary("en")).toBeNull();
  });

  it("fills in names, and picks singular or plural the way each language does", () => {
    try {
      speak("fr", fr);
      expect(t("{name} is speaking.", { name: "Hugo" })).toBe(fr["{name} is speaking."].replace("{name}", "Hugo"));
      // None is singular in French.
      expect(count(0, "{n} lesson", "{n} lessons")).toBe(fr["{n} lesson"].replace("{n}", "0"));
      speak("de", de);
      expect(count(0, "{n} lesson", "{n} lessons")).toBe(de["{n} lessons"].replace("{n}", "0"));
      expect(midSentence(t("Not at all"))).toBe("gar nicht");
    } finally {
      speak("en", null);
    }
    expect(t("I’m finished")).toBe("I’m finished");
  });

  it("starts in the first language we have that the browser asks for", () => {
    expect(guessLanguage(["ca", "es-MX", "en"])).toBe("es");
    expect(guessLanguage(["pt-PT"])).toBe("pt");
    expect(guessLanguage(["ja"])).toBe("en");
    expect(guessLanguage(undefined)).toBe("en");
  });

  it("recognises an aside whatever kind of space the AI puts before its colon", () => {
    for (const text of ["Je sors un instant de la scène : bonjour.", "Je sors un instant de la scène\u202f: bonjour.", "Je sors un instant de la scène: bonjour."]) {
      expect(isAside(text)).toBe(true);
      expect(withoutAside(text)).toBe("Bonjour.");
    }
    expect(isAside("Je sors un instant.")).toBe(false);
  });
});
