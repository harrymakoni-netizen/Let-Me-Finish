import type { Scenario } from "../content/scenarios";
import { currentLanguage, t } from "../i18n";
import { plain } from "../i18n/words";
import { CRISIS_REPLY, suggestsCrisis } from "../safety/screen";
import { makeTx } from "../terms";
import type { ChatMessage, Term } from "../types";
import { LISTENING } from "./listening";

/**
 * The scripted partner.
 *
 * It needs no network and sends nothing anywhere. It walks through the
 * scenario's lines in order, with a few human touches: it will repeat itself
 * if asked, takes a mention of stammering in its stride, and never says a
 * word about how someone speaks.
 */

export interface PartnerLine {
  text: string;
  closing: boolean;
  aside: boolean;
  beat: number;
  /** This line points to real help. */
  support?: boolean;
}

/** Lines any partner may need, in any scene. */
export const COMMON_LINES = {
  again: "Of course.",
  acknowledgement: "No problem at all.",
  after: ["Is there anything else you’d like to say?", "Okay.", "Alright."],
} as const;

export const CLINICAL_REPLY =
  "Stepping out of the scene for a moment: I’m a scripted practice partner, so I can’t assess or advise on speech. A qualified {therapist} can, and the lessons here have general information. Shall we carry on?";

/**
 * Which line of the script the conversation has reached. Lines spoken by the
 * AI partner carry no number, so if the scripted partner takes over part-way
 * through (the connection dropped, say) it picks up at roughly the same place
 * instead of starting the scene again.
 */
function lastBeat(scenario: Scenario, messages: ChatMessage[]): number {
  const spoken = messages.filter((m) => m.role === "partner" && !m.aside);
  const last = spoken[spoken.length - 1];
  if (!last) return 0;
  if (typeof last.beat === "number") return last.beat;
  return Math.max(0, spoken.length - (scenario.opener ? 1 : 0));
}

export function scriptedReply(scenario: Scenario, messages: ChatMessage[], term: Term): PartnerLine {
  const tx = makeTx(term);
  const hears = LISTENING[currentLanguage()];
  // Empty when they spoke aloud with nothing listening: the scene simply carries on.
  const said = plain([...messages].reverse().find((m) => m.role === "user")?.text ?? "");
  const previousLine = [...messages].reverse().find((m) => m.role === "partner" && !m.aside);
  const beat = lastBeat(scenario, messages);

  // Stepping in before a word was said (the AI partner couldn't be reached): open the scene.
  if (messages.length === 0 && scenario.opener) {
    return { text: tx(scenario.opener), closing: false, aside: false, beat: 0 };
  }

  if (suggestsCrisis(said)) {
    return { text: t(CRISIS_REPLY), closing: false, aside: true, beat, support: true };
  }

  if (hears.clinical.test(said)) {
    return { text: tx(CLINICAL_REPLY), closing: false, aside: true, beat };
  }

  if (previousLine && hears.repeat.test(said)) {
    const again = t(COMMON_LINES.again);
    // A line that already opens this way shouldn't do it twice.
    const line = previousLine.text.startsWith(`${again} `) ? previousLine.text : `${again} ${previousLine.text}`;
    return { text: line, closing: false, aside: false, beat };
  }

  const closingBeat = scenario.beats.length + 1;
  let next = beat + 1;
  // A goodbye skips ahead to the scene's closing line.
  if (hears.goodbye.test(said) && next < closingBeat && messages.some((m) => m.role === "partner")) {
    next = closingBeat;
  }

  let text: string;
  let closing = false;
  if (next <= scenario.beats.length) {
    text = tx(scenario.beats[next - 1]);
  } else if (next === closingBeat) {
    text = tx(scenario.closing);
    closing = true;
  } else {
    text = t(COMMON_LINES.after[(next - closingBeat - 1) % COMMON_LINES.after.length]);
    closing = true;
  }

  // Someone mentioning their stammer gets a brief, matter-of-fact reply — once.
  const acknowledgement = t(COMMON_LINES.acknowledgement);
  const alreadyAcknowledged = messages.some((m) => m.role === "partner" && m.text.startsWith(acknowledgement));
  if (hears.stammer.test(said) && !alreadyAcknowledged) {
    text = `${acknowledgement} ${text}`;
  }

  return { text, closing, aside: false, beat: next };
}
