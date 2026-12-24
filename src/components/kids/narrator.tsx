"use client";

import { Square, Volume2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { t } from "@/lib/i18n";
import type { Speaker } from "@/lib/speech/speaker";
import { createSpeaker } from "@/lib/speech/voice";
import { cx } from "@/lib/util";
import { Dot, type Mood } from "./dot";

export interface Narrator {
  /** What is being read out now. Empty when nothing is. */
  saying: readonly string[];
  say: (...lines: string[]) => void;
  hush: () => void;
}

const NOTHING: readonly string[] = [];

/**
 * Dot's voice. It only ever answers a tap: nothing on a child's screen speaks
 * up by itself, and whatever is being read stops as soon as they move on.
 */
export function useNarrator(): Narrator {
  const speaker = useRef<Speaker | null>(null);
  const [saying, setSaying] = useState(NOTHING);

  const hush = useCallback(() => {
    speaker.current?.cancel();
    speaker.current = null;
    setSaying(NOTHING);
  }, []);

  const say = useCallback(
    (...lines: string[]) => {
      hush();
      const next = createSpeaker(() => "guide");
      if (!next) return;
      speaker.current = next;
      next.unlock();
      next.onIdle = () => setSaying(NOTHING);
      setSaying(lines);
      for (const line of lines) next.speak(line);
    },
    [hush],
  );

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") hush();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      hush();
    };
  }, [hush]);

  return { saying, say, hush };
}

/** Have something read out, or stop it. */
export function Listen({
  narrator,
  lines,
  onPress,
  className,
}: {
  narrator: Narrator;
  lines: readonly string[];
  /** Told first whether this starts the reading or stops it. */
  onPress?: (starting: boolean) => void;
  className?: string;
}) {
  const on = narrator.saying.length > 0 && narrator.saying.join() === lines.join();
  const Icon = on ? Square : Volume2;
  return (
    <button
      type="button"
      onClick={() => {
        onPress?.(!on);
        if (on) narrator.hush();
        else narrator.say(...lines);
      }}
      className={cx(
        "inline-flex min-h-12 items-center gap-2.5 rounded-full border-2 border-line-strong bg-ground px-5 font-semibold text-ink transition-colors hover:border-ink",
        className,
      )}
    >
      <Icon aria-hidden="true" className={cx("size-5", on && "scale-75 fill-current")} />
      {on ? t("Stop") : t("Listen")}
    </button>
  );
}

/** Dot, saying something that can also be read. */
export function DotSays({
  narrator,
  lines,
  mood = "hello",
  className,
}: {
  narrator: Narrator;
  lines: readonly string[];
  mood?: Mood;
  className?: string;
}) {
  const talking = narrator.saying.length > 0 && narrator.saying.join() === lines.join();
  return (
    <div className={cx("@container", className)}>
      <div className="flex items-end gap-4 @max-xs:flex-col @max-xs:items-start @max-xs:gap-2 sm:gap-6">
        <Dot mood={talking ? "talking" : mood} className="w-20 shrink-0 text-line-strong @max-xs:w-16 sm:w-28" />
        <div className="relative min-w-0 flex-1 rounded-3xl bg-surface p-5 sm:p-6">
          <span
            aria-hidden="true"
            className="absolute -left-1.5 bottom-9 size-5 rotate-45 rounded-sm bg-surface @max-xs:hidden"
          />
          <div className="relative">
            {lines.map((line) => (
              <p key={line} className="font-display text-xl leading-snug sm:text-2xl sm:leading-snug [&+&]:mt-3">
                {line}
              </p>
            ))}
            <Listen narrator={narrator} lines={lines} className="mt-4" />
          </div>
        </div>
      </div>
    </div>
  );
}
