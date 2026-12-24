import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import ts from "typescript";
import { CONSENTS } from "../consent";
import { DOT, KIDS_PLACES, STORIES } from "../content/kids";
import { MODULES } from "../content/modules";
import {
  EXPERIENCE_OPTIONS,
  GOAL_OPTIONS,
  RATING_ITEMS,
  REGION_OPTIONS,
  SITUATION_OPTIONS,
  SUPPORT_OPTIONS,
  TAKE_PART,
  type Option,
} from "../content/options";
import { ALL_SCENARIOS, CUSTOM_LINES, type Scenario } from "../content/scenarios";
import { CLINICAL_REPLY, COMMON_LINES } from "../conversation/scripted";
import { stepsFor } from "../daily";
import { suggestNextSteps } from "../journey";
import { CRISIS_REPLY, DECLINED_REPLY, NEUTRAL_LINE } from "../safety/screen";
import type { Journey } from "../types";

/**
 * Every string the app can put on a screen or say out loud, for the tests and
 * for `npm run strings`. The app itself never loads this file.
 *
 * There are two sources: whatever is written inside `t()` and its relations in
 * the code, which are found by reading the code, and the content files, whose
 * strings are translated where they are shown.
 */

/** Which part of a call holds something to translate. */
const CALLS: Record<string, readonly number[]> = { t: [0], tx: [0], msg: [0], rich: [0], count: [1, 2] };

/** The strings an expression can come to: "a", x ? "a" : "b", x ?? "a". */
function literals(node: ts.Node): string[] {
  if (ts.isStringLiteralLike(node)) return [node.text];
  if (ts.isParenthesizedExpression(node)) return literals(node.expression);
  if (ts.isConditionalExpression(node)) return [...literals(node.whenTrue), ...literals(node.whenFalse)];
  if (ts.isBinaryExpression(node)) return [...literals(node.left), ...literals(node.right)];
  return [];
}

function stringsIn(source: ts.SourceFile): string[] {
  const found: string[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
      for (const at of CALLS[node.expression.text] ?? []) if (node.arguments[at]) found.push(...literals(node.arguments[at]));
    }
    // <Say text="…" />
    if (ts.isJsxSelfClosingElement(node) && node.tagName.getText(source) === "Say") {
      for (const attribute of node.attributes.properties) {
        const value = ts.isJsxAttribute(attribute) ? attribute.initializer : undefined;
        if (value && ts.isStringLiteral(value)) found.push(value.text);
      }
    }
    // The name of a page, on its browser tab: export const metadata = { title: "…" }.
    if (ts.isVariableDeclaration(node) && node.name.getText(source) === "metadata" && node.initializer) {
      const title =
        ts.isObjectLiteralExpression(node.initializer) &&
        node.initializer.properties.find((p) => p.name?.getText(source) === "title");
      if (title && ts.isPropertyAssignment(title)) found.push(...literals(title.initializer));
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

function codeFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return codeFiles(path);
    return /\.tsx?$/.test(entry.name) && !/\.test\.ts$/.test(entry.name) ? [path] : [];
  });
}

const words = (...parts: (string | readonly string[] | undefined | null)[]): string[] =>
  parts.flatMap((p) => p ?? []).filter((p) => p.trim() !== "");

const ofScenario = (s: Scenario) =>
  words(s.title, s.summary, s.setting, s.partner, s.name, s.opener, s.userOpensWith, s.tryThis, s.beats, s.closing);
const ofOption = (o: Option) => words(o.label, o.detail, o.teen);

/** What the content files hold, by the file it lives in. */
function contentStrings(): Record<string, string[]> {
  const journey = { attempt: { outcome: "partly" }, reflection: { ratings: { avoidance: 5 } } } as unknown as Journey;
  const done = { attempt: { outcome: "did" } } as unknown as Journey;
  return {
    "content/scenarios": [
      ...ALL_SCENARIOS.flatMap(ofScenario),
      ...words(CUSTOM_LINES.opener, CUSTOM_LINES.beats, CUSTOM_LINES.closing),
    ],
    "content/kids": [
      ...KIDS_PLACES.map((p) => p.title),
      ...STORIES.flatMap((s) => [s.title, ...s.pages.map((p) => p.text)]),
      ...Object.values(DOT),
    ],
    "content/modules": MODULES.flatMap((m) => words(m.title, m.summary, m.steps, m.notes, m.contraindications, m.tags)),
    "content/options": [
      ...[GOAL_OPTIONS, SITUATION_OPTIONS, EXPERIENCE_OPTIONS, TAKE_PART as Option[], SUPPORT_OPTIONS].flat().flatMap(ofOption),
      ...REGION_OPTIONS.map((r) => r.label),
      ...Object.values(RATING_ITEMS).flatMap((r) => [r.title, r.question, r.momentQuestion, r.low, r.high]),
    ],
    consent: Object.values(CONSENTS).flatMap((c) => words(c.title, c.summary, c.details, c.whenOff)),
    daily: stepsFor("standard").flatMap((s) => words(s.title, s.detail, s.action)),
    journey: [...suggestNextSteps(journey), ...suggestNextSteps(done)].flatMap((s) => words(s.label, s.detail)),
    partner: [
      ...words(COMMON_LINES.again, COMMON_LINES.acknowledgement, COMMON_LINES.after),
      CLINICAL_REPLY,
      CRISIS_REPLY,
      DECLINED_REPLY,
      NEUTRAL_LINE,
    ],
  };
}

export interface Entry {
  text: string;
  /** The places it is used. */
  where: string[];
}

/** Every string to translate, once each, in a steady order. `src` is the folder the code is in. */
export function catalogue(src: string): Entry[] {
  const entries = new Map<string, Set<string>>();
  const add = (text: string, where: string) => {
    if (text.trim() !== "") entries.set(text, (entries.get(text) ?? new Set()).add(where));
  };
  for (const path of codeFiles(src).sort()) {
    // What the server and the language model say to each other never reaches a screen.
    if (/lib\/(server|i18n)\//.test(path)) continue;
    const source = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest, true);
    for (const text of stringsIn(source)) add(text, relative(src, path));
  }
  for (const [where, texts] of Object.entries(contentStrings())) for (const text of texts) add(text, where);
  return [...entries].map(([text, where]) => ({ text, where: [...where] }));
}

export const placeholders = (text: string): string[] => [...text.matchAll(/\{([A-Za-z]+)\}/g)].map((m) => m[1]).sort();
export const tags = (text: string): string[] => [...text.matchAll(/<\/?[a-z]+>/g)].map((m) => m[0]).sort();
