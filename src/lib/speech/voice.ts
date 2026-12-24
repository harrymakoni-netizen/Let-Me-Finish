"use client";

import { LANGUAGES, currentLanguage, locale, type Lang } from "../i18n";
import { useApp } from "../store";
import { accentFor, type Accent } from "./accents";
import { openClipBook, type VoiceRole } from "./clips";
import { BrowserSpeaker, NaturalSpeaker, speechSynthesisAvailable, type Speaker } from "./speaker";

/** The accent to use: theirs if they picked one, or the nearest to their browser's. */
export function chosenAccent(lang: Lang = currentLanguage()): Accent {
  const browser = typeof navigator === "undefined" ? [] : (navigator.languages ?? [navigator.language]);
  return accentFor(lang, useApp.getState().data.settings.voice.accent, browser);
}

/** Recordings need nothing but a browser that plays sound, and every browser does. */
function canPlay(): boolean {
  return typeof window !== "undefined" && typeof window.Audio === "function";
}

/**
 * A voice set up the way they like it, or null if this device can make no
 * sound. Changes to speed and voice apply from the next line on.
 *
 * `lang` is for hearing a language before switching to it.
 */
export function createSpeaker(
  role: (line: string) => VoiceRole,
  { deviceOnly, lang }: { deviceOnly?: boolean; lang?: Lang } = {},
): Speaker | null {
  const voice = () => useApp.getState().data.settings.voice;
  const other = lang === undefined || lang === currentLanguage() ? undefined : LANGUAGES.find((l) => l.id === lang);
  const device = speechSynthesisAvailable()
    ? new BrowserSpeaker(window.speechSynthesis, () => ({
        voiceURI: other ? null : voice().voiceURI,
        rate: voice().rate,
        lang: other?.locale ?? locale(),
      }))
    : null;
  if (deviceOnly || !voice().natural || !canPlay()) return device;
  return new NaturalSpeaker({ book: openClipBook(chosenAccent(lang)), role, rate: () => voice().rate, fallback: device });
}
