import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * The palette is written out by hand for each theme, so check it by machine:
 * every pairing the interface relies on has to stay readable, and the two
 * copies of the dark values have to stay the same.
 */

type Tokens = Record<string, string>;

const css = readFileSync(fileURLToPath(new URL("./globals.css", import.meta.url)), "utf8");

function block(selector: string): Tokens {
  const lines = css.split("\n");
  const start = lines.findIndex((l) => l.trim() === `${selector} {`);
  if (start < 0) throw new Error(`No rule for ${selector}`);
  const tokens: Tokens = {};
  for (const line of lines.slice(start + 1)) {
    if (line.trim() === "}") break;
    const match = line.match(/^\s*(?:--([\w-]+)|(background-color)):\s*(#[0-9a-f]{6});/);
    if (match) tokens[match[1] ?? match[2]] = match[3];
  }
  return tokens;
}

const light = block(":root");
const dark = block(':root[data-theme="dark"]');
const yours = block(".yours.yours.yours");
yours.ground = yours["background-color"];

const themes: [string, Tokens][] = [
  ["light", light],
  ["dark", dark],
  ["light stage", { ...light, ...block(".stage") }],
  ["dark stage", { ...dark, ...block(':root[data-theme="dark"] .stage') }],
];

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Lists what fails, by name, so a bad value is easy to find. */
function failures(t: Tokens, pairs: [text: string, behind: string[], atLeast: number][]): string[] {
  return pairs.flatMap(([text, behind, atLeast]) =>
    behind
      .filter((b) => !(contrast(t[text], t[b]) >= atLeast))
      .map((b) => `${text} on ${b}: ${contrast(t[text], t[b]).toFixed(2)}, needs ${atLeast}`),
  );
}

describe("palette", () => {
  it.each(themes)("keeps text and controls readable: %s", (_, t) => {
    expect(
      failures(t, [
        ["ink", ["ground", "surface", "sunk", "sea-wash", "warn-wash", "danger-wash"], 7],
        ["ink-soft", ["ground", "surface", "sunk", "sea-wash"], 4.5],
        ["ink-faint", ["ground", "surface", "sunk"], 4.5],
        ["sea", ["ground", "surface", "sunk", "sea-wash"], 4.5],
        ["on-sea", ["sea", "sea-deep"], 4.5],
        ["on-voice", ["voice", "voice-deep"], 4.5],
        ["warn", ["warn-wash"], 4.5],
        ["danger", ["ground", "surface", "danger-wash"], 4.5],
        ["on-danger", ["danger", "danger-deep"], 4.5],
        // Shapes and outlines rather than words.
        ["line-strong", ["ground", "surface"], 3],
        ["voice-art", ["ground", "surface"], 3],
        ["focus", ["ground", "surface"], 3],
        ["art-you", ["art-everyday", "art-phone", "art-work"], 3],
        ["art-them", ["art-everyday", "art-phone", "art-work"], 3],
      ]),
    ).toEqual([]);
  });

  it("keeps your own words readable", () => {
    expect(
      failures(yours, [
        ["ink", ["ground", "surface"], 7],
        ["ink-soft", ["ground", "surface"], 4.5],
        ["sea", ["ground", "surface"], 4.5],
        ["line-strong", ["ground"], 3],
      ]),
    ).toEqual([]);
  });

  it("uses the same dark values whether they are chosen or follow the system", () => {
    expect(block(":root:not([data-theme])")).toEqual(dark);
    expect(block(":root:not([data-theme]) .stage")).toEqual(block(':root[data-theme="dark"] .stage'));
  });
});
