import { ALL_SCENARIOS, CUSTOM_LINES } from "../content/scenarios";
import { DOT, KIDS_SCENARIOS, STORIES } from "../content/kids";
import { CLINICAL_REPLY, COMMON_LINES } from "../conversation/scripted";
import { currentLanguage } from "../i18n";
import { CRISIS_REPLY } from "../safety/screen";
import { makeTx } from "../terms";
import type { Term } from "../types";
import { clipId, type VoiceRole } from "./clips";
import { SAMPLES, SAMPLE_VOICES } from "./samples";

/**
 * Every line the app itself can say, and whose voice says it. `scripts/voices`
 * records them, and a test checks that none is missing. The app never loads this.
 */

export interface SpokenLine {
  id: string;
  role: VoiceRole;
  text: string;
}

/** Everyone who appears in a scene, and what they say in it. */
const CAST: { voice: VoiceRole; lines: string[] }[] = [
  ...ALL_SCENARIOS.map((s) => ({ voice: s.voice, lines: [s.opener ?? "", ...s.beats, s.closing] })),
  { voice: "woman", lines: [CUSTOM_LINES.opener, ...CUSTOM_LINES.beats, CUSTOM_LINES.closing] },
];

/** The lines in the language the app is speaking now. */
export function spokenLines(): SpokenLine[] {
  const said: [VoiceRole, string][] = [];

  for (const { voice, lines } of CAST) said.push(...lines.map((line): [VoiceRole, string] => [voice, line]));
  for (const voice of new Set(CAST.map((c) => c.voice))) {
    for (const line of [COMMON_LINES.again, COMMON_LINES.acknowledgement, ...COMMON_LINES.after]) said.push([voice, line]);
  }

  // Dot, who also speaks whenever a scripted partner steps out of the scene.
  const guide = [
    CLINICAL_REPLY,
    CRISIS_REPLY,
    ...Object.values(DOT),
    ...STORIES.flatMap((story) => story.pages.map((page) => page.text)),
    // What a child can have read out before a scene, and the first idea for something to say in it.
    ...KIDS_SCENARIOS.flatMap((s) => [s.setting, s.userOpensWith ?? "", s.tryThis[0] ?? ""]),
  ];
  said.push(...guide.map((line): [VoiceRole, string] => ["guide", line]));

  // In English there are two sets of words for stammering; everywhere else these come out the same.
  const lines = new Map<string, SpokenLine>();
  const add = (role: VoiceRole, text: string) => {
    if (text) lines.set(clipId(role, text), { id: clipId(role, text), role, text });
  };
  for (const term of ["stammer", "stutter"] satisfies Term[]) {
    const tx = makeTx(term);
    for (const [role, line] of said) add(role, line && tx(line));
  }
  for (const { role } of SAMPLE_VOICES) add(role, SAMPLES[currentLanguage()]);
  return [...lines.values()];
}
