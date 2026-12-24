import type { Lang } from "../i18n";
import type { VoiceRole } from "./clips";

/**
 * What a voice says so you can hear what it is like. These aren't looked up in
 * the dictionaries: people try out a language before they switch to it.
 */
export const SAMPLES: Record<Lang, string> = {
  en: "Hello. Take all the time you need. I’ll wait until you’ve finished.",
  es: "Hola. Tómate todo el tiempo que necesites. Yo espero hasta que termines.",
  fr: "Bonjour. Prenez tout votre temps. J’attends que vous ayez fini.",
  pt: "Olá. Fale no seu tempo. Eu espero até você terminar.",
  it: "Ciao. Prenditi tutto il tempo che ti serve. Io aspetto che tu abbia finito.",
  de: "Hallo. Nimm dir so viel Zeit, wie du brauchst. Ich warte, bis du fertig bist.",
};

/** The voices worth hearing first, by the names they have in the scenes. */
export const SAMPLE_VOICES: { role: VoiceRole; name: string }[] = [
  { role: "woman", name: "Priya" },
  { role: "man", name: "Sam" },
];
