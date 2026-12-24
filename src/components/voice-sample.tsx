"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { currentLanguage, type Lang } from "@/lib/i18n";
import type { VoiceRole } from "@/lib/speech/clips";
import { SAMPLES } from "@/lib/speech/samples";
import type { Speaker } from "@/lib/speech/speaker";
import { createSpeaker } from "@/lib/speech/voice";

export interface Sample {
  role: VoiceRole;
  lang: Lang;
}

/** Hear what a voice is like. Samples stop when you leave, and never talk over each other. */
export function useSample() {
  const speaker = useRef<Speaker | null>(null);
  const [playing, setPlaying] = useState<Sample | null>(null);

  const stop = useCallback(() => {
    speaker.current?.cancel();
    speaker.current = null;
    setPlaying(null);
  }, []);
  useEffect(() => () => speaker.current?.cancel(), []);

  const play = useCallback(
    (role: VoiceRole, lang: Lang = currentLanguage()) => {
      stop();
      const next = createSpeaker(() => role, { lang });
      if (!next) return;
      speaker.current = next;
      next.unlock();
      next.onIdle = () => setPlaying(null);
      setPlaying({ role, lang });
      next.speak(SAMPLES[lang]);
    },
    [stop],
  );

  return { playing, play, stop };
}
