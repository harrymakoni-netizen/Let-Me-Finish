"use client";

import { Check, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useData, useHydrated } from "@/lib/hooks";
import { t } from "@/lib/i18n";
import { Arc } from "./brand";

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

/**
 * The promise, to try for yourself: Sam does not reply until the visitor
 * presses the dot, however long that takes.
 */
export function PatienceDemo() {
  const [stage, setStage] = useState<"waiting" | "replying" | "replied">("waiting");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const finish = () => {
    if (stage !== "waiting") return;
    setStage("replying");
    timer.current = setTimeout(() => setStage("replied"), 900);
  };

  return (
    <section
      aria-label={t("Try it: a conversation that waits")}
      className="mx-auto w-full max-w-[33rem] rounded-t-full bg-surface px-6 pb-9 pt-[34%] sm:px-12 sm:pt-[9.5rem]"
    >
      <div className="space-y-5">
        <div>
          <p className="text-sm text-ink-soft">{t("Sam, at the café")}</p>
          <p className="mt-1 font-display text-xl sm:text-2xl">{t("Hi there! What can I get for you?")}</p>
        </div>
        <div className="yours ml-auto w-fit max-w-[92%] rounded-[1.25rem] px-5 py-3.5">
          <p className="text-sm text-ink-soft">{t("You")}</p>
          <p className="mt-0.5 font-display text-xl leading-relaxed">
            I’d like a
            <span aria-hidden="true" className="mx-2 inline-block h-0.5 w-14 -translate-y-1 rounded-full bg-ink/40 sm:w-20" />
            <span className="sr-only"> {t("(a long pause)")} </span>
            flat white, please.
          </p>
        </div>
        <div aria-live="polite" className="min-h-[3.75rem]">
          {stage === "replied" ? (
            <div className="rise">
              <p className="text-sm text-ink-soft">{t("Sam")}</p>
              <p className="mt-1 font-display text-xl sm:text-2xl">{t("Sure. What size would you like?")}</p>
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
          onClick={stage === "replied" ? () => setStage("waiting") : finish}
          className="group flex flex-col items-center gap-2.5 rounded-3xl p-1 font-display text-xl font-semibold"
        >
          <span className="relative flex w-40 justify-center pt-13">
            {stage === "waiting" ? (
              <span aria-hidden="true" className="arrive absolute inset-x-0 top-0">
                <Arc className="held w-full" />
              </span>
            ) : null}
            <span
              className={`relative flex size-20 items-center justify-center rounded-full transition-transform duration-150 group-active:scale-95 ${
                stage === "waiting" ? "bg-voice text-on-voice group-hover:bg-voice-deep" : "border-[3px] border-ink"
              }`}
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
