"use client";

import { currentLanguage, locale } from "../i18n";
import { useApp } from "../store";
import { accentFor, type Accent } from "./accents";
import { openClipBook, type VoiceRole } from "./clips";
import { BrowserSpeaker, NaturalSpeaker, speechSynthesisAvailable, type Speaker } from "./speaker";

/** The accent in use now: theirs if they picked one, or the nearest to their browser's. */
export function chosenAccent(): Accent {
  const browser = typeof navigator === "undefined" ? [] : (navigator.languages ?? [navigator.language]);
  return accentFor(currentLanguage(), useApp.getState().data.settings.voice.accent, browser);
}

/** Recordings need nothing but a browser that plays sound, and every browser does. */
function canPlay(): boolean {
  return typeof window !== "undefined" && typeof window.Audio === "function";
}

/**
 * A voice set up the way they like it, or null if this device can make no
 * sound. Changes to speed and voice apply from the next line on.
 */
export function createSpeaker(role: (line: string) => VoiceRole, options: { deviceOnly?: boolean } = {}): Speaker | null {
  const voice = () => useApp.getState().data.settings.voice;
  const device = speechSynthesisAvailable()
    ? new BrowserSpeaker(window.speechSynthesis, () => ({ voiceURI: voice().voiceURI, rate: voice().rate, lang: locale() }))
    : null;
  if (options.deviceOnly || !voice().natural || !canPlay()) return device;
  return new NaturalSpeaker({ book: openClipBook(chosenAccent()), role, rate: () => voice().rate, fallback: device });
}
