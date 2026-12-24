import { readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ALL_SCENARIOS, scenarioFromCustom } from "../content/scenarios";
import { COMMON_LINES } from "../conversation/scripted";
import { LANG_IDS, dictionary, speak, t } from "../i18n";
import { makeTx } from "../terms";
import type { Term } from "../types";
import { ACCENTS, ACCENTS_FOR } from "./accents";
import { ClipBook, clipId, openClipBook } from "./clips";
import { spokenLines, type SpokenLine } from "./lines";

describe("finding the recordings of a line", () => {
  const book = new ClipBook("en-GB", [
    clipId("man", "Of course."),
    clipId("man", "Sure. What size would you like?"),
    clipId("man", "Small, medium or large?"),
    clipId("woman", "Thank you, Dr. Singh. See you soon!"),
  ]);
  const at = (text: string, role: "man" | "woman" = "man") => `/voice/en-GB/${clipId(role, text)}.mp3`;

  it("is one file for a line recorded whole", () => {
    expect(book.plan("man", "Of course.")).toEqual([at("Of course.")]);
    expect(book.plan("woman", "Thank you, Dr. Singh.  See you soon!")).toEqual([
      at("Thank you, Dr. Singh. See you soon!", "woman"),
    ]);
  });

  it("is several for a line put together from others, using the longest there are", () => {
    expect(book.plan("man", "Of course. Sure. What size would you like? Small, medium or large?")).toEqual([
      at("Of course."),
      at("Sure. What size would you like?"),
      at("Small, medium or large?"),
    ]);
  });

  it("is nothing if any of it is missing, or belongs to someone else’s voice", () => {
    expect(book.plan("man", "Of course. What was the name?")).toBeNull();
    expect(book.plan("woman", "Of course.")).toBeNull();
    expect(book.plan("man", "")).toBeNull();
  });
});

describe.each(ACCENTS)("the recordings in %s", (accent) => {
  const lang = LANG_IDS.find((id) => ACCENTS_FOR[id].includes(accent))!;
  const folder = fileURLToPath(new URL(`../../../public/voice/${accent}`, import.meta.url));
  let lines: SpokenLine[];
  let listed: string[];

  beforeAll(async () => {
    speak(lang, await dictionary(lang));
    lines = spokenLines();
    listed = ((await import(`./clips/${accent}.json`)) as { default: string[] }).default;
  });
  afterAll(() => speak("en", null));

  // If this fails, a line has changed since it was recorded: see scripts/voices/README.md.
  it("cover every line the app can say, and nothing else", () => {
    const has = new Set(listed);
    expect(lines.filter((l) => !has.has(l.id)).map((l) => `${l.role}: ${l.text}`)).toEqual([]);
    expect(listed.length).toBe(lines.length);
  });

  it("are all there", () => {
    const files = readdirSync(folder);
    expect(files.sort()).toEqual(listed.map((id) => `${id}.mp3`).sort());
    // Nothing cut off at the start, and nothing left uncompressed.
    for (const file of files) {
      const { size } = statSync(`${folder}/${file}`);
      expect(size, file).toBeGreaterThan(1500);
      expect(size, file).toBeLessThan(400_000);
    }
  });

  it("cover a scene however it goes", async () => {
    const book = (await openClipBook(accent))!;
    const own = scenarioFromCustom({
      title: "a",
      partner: "b",
      setting: "c",
      aim: "",
      channel: "in_person",
      whoStarts: "partner",
    });
    for (const term of ["stammer", "stutter"] satisfies Term[]) {
      const tx = makeTx(term);
      for (const s of [...ALL_SCENARIOS, own]) {
        for (const line of [s.opener, ...s.beats, s.closing].flatMap((l) => (l ? [tx(l)] : []))) {
          // Said once, said again when asked, and said after someone mentions their stammer.
          for (const said of [line, `${t(COMMON_LINES.again)} ${line}`, `${t(COMMON_LINES.acknowledgement)} ${line}`]) {
            expect(book.plan(s.voice, said), `${s.id}: ${said}`).not.toBeNull();
          }
        }
        for (const after of COMMON_LINES.after) expect(book.plan(s.voice, t(after)), s.id).not.toBeNull();
      }
    }
  });
});
