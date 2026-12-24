"use client";

import { Check, RotateCcw, Square, Volume2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getScenario } from "@/lib/content/scenarios";
import { useData, useHydrated } from "@/lib/hooks";
import { t } from "@/lib/i18n";
import type { Speaker } from "@/lib/speech/speaker";
import { createSpeaker } from "@/lib/speech/voice";
import { cx } from "@/lib/util";
import { Arc } from "./brand";
import { rich } from "./language";

/** People who have already set up go straight to their own space. */
export function SkipToHome() {
  const router = useRouter();
  const hydrated = useHydrated();
  const onboarded = useData((d) => Boolean(d.onboardedAt));
  useEffect(() => {
    if (hydrated && onboarded) router.replace("/home");
  }, [hydrated, onboarded, router]);
  return null;
}

/** The first two things Sam says in the café scene. */
const SAM = getScenario("coffee-order");
const HELLO = SAM?.opener ?? "";
const REPLY = SAM?.beats[0] ?? "";

/**
 * The promise, to try for yourself: Sam does not reply until the visitor
 * presses the dot, however long that takes. Sam can be heard as well, but only
 * by someone who has asked to: nothing on a front page should start talking.
 */
export function PatienceDemo() {
  const [stage, setStage] = useState<"waiting" | "replying" | "replied">("waiting");
  const [speaking, setSpeaking] = useState(false);
  const speaker = useRef<Speaker | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      speaker.current?.cancel();
    },
    [],
  );

  const say = (line: string) => {
    if (!speaker.current) return;
    speaker.current.cancel();
    setSpeaking(true);
    speaker.current.speak(line);
  };
  const hush = () => {
    speaker.current?.cancel();
    setSpeaking(false);
  };
  const listen = () => {
    if (speaking) {
      hush();
      // Not another word, unless they ask again.
      speaker.current = null;
      return;
    }
    speaker.current ??= createSpeaker(() => "man");
    if (!speaker.current) return;
    speaker.current.onIdle = () => setSpeaking(false);
    speaker.current.unlock();
    say(t(stage === "replied" ? REPLY : HELLO));
  };
  const finish = () => {
    if (stage !== "waiting") return;
    hush();
    speaker.current?.unlock();
    setStage("replying");
    timer.current = setTimeout(() => {
      setStage("replied");
      say(t(REPLY));
    }, 900);
  };
  const Icon = speaking ? Square : Volume2;

  return (
    <section
      aria-label={t("Try it: a conversation that waits")}
      className="mx-auto w-full max-w-[33rem] rounded-t-full bg-surface px-6 pb-9 pt-[34%] sm:px-12 sm:pt-[9.5rem]"
    >
      <div className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-sm text-ink-soft">{t("Sam, at the café")}</p>
            <p className="mt-1 font-display text-xl sm:text-2xl">{t(HELLO)}</p>
          </div>
          <button
            type="button"
            onClick={listen}
            className="flex size-12 shrink-0 items-center justify-center rounded-full border-2 border-line-strong transition-colors hover:border-ink"
          >
            <Icon aria-hidden="true" className={cx("size-5", speaking && "scale-75 fill-current")} />
            <span className="sr-only">{speaking ? t("Stop") : t("Hear {name}", { name: t("Sam") })}</span>
          </button>
        </div>
        <div className="yours ml-auto w-fit max-w-[92%] rounded-[1.25rem] px-5 py-3.5">
          <p className="text-sm text-ink-soft">{t("You")}</p>
          <p className="mt-0.5 font-display text-xl leading-relaxed">
            {rich("I’d like a <pause>(a long pause)</pause> flat white, please.", {
              pause: (s) => (
                <>
                  <span
                    aria-hidden="true"
                    className="mx-1 inline-block h-0.5 w-14 -translate-y-1 rounded-full bg-ink/40 sm:w-20"
                  />
                  <span className="sr-only">{s}</span>
                </>
              ),
            })}
          </p>
        </div>
        <div aria-live="polite" className="min-h-[5.5rem] sm:min-h-[6rem]">
          {stage === "replied" ? (
            <div className="rise">
              <p className="text-sm text-ink-soft">{t("Sam")}</p>
              <p className="mt-1 font-display text-xl sm:text-2xl">{t(REPLY)}</p>
            </div>
          ) : (
            <p className="pt-3 text-ink-soft">
              {stage === "waiting" ? t("Sam is waiting. Leave it as long as you like.") : t("Sam is replying…")}
            </p>
          )}
        </div>
      </div>
      <div className="mt-3 flex justify-center">
        <button
          type="button"
          onClick={
            stage === "replied"
              ? () => {
                  hush();
                  setStage("waiting");
                }
              : finish
          }
          className="group flex flex-col items-center gap-2.5 rounded-3xl p-1 font-display text-xl font-semibold"
        >
          <span className="relative flex w-40 justify-center pt-13">
            {stage === "waiting" ? (
              <span aria-hidden="true" className="arrive absolute inset-x-0 top-0">
                <Arc className="held w-full" />
              </span>
            ) : null}
            <span
              className={cx(
                "relative flex size-20 items-center justify-center rounded-full transition-transform duration-150 group-active:scale-95",
                stage === "waiting" ? "bg-voice text-on-voice group-hover:bg-voice-deep" : "border-[3px] border-ink",
              )}
            >
              {stage === "waiting" ? <Check aria-hidden="true" className="size-9" strokeWidth={2.5} /> : null}
              {stage === "replied" ? <RotateCcw aria-hidden="true" className="size-7" /> : null}
            </span>
          </span>
          {stage === "waiting" ? t("I’m finished") : stage === "replying" ? t("Sam’s turn") : t("Try it again")}
        </button>
      </div>
    </section>
  );
}
