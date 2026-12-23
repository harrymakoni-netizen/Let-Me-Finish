"use client";

import { Check, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useData, useHydrated } from "@/lib/hooks";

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
    <section aria-label="Try it: a conversation that waits" className="rounded-card bg-night-raised p-5 sm:p-8">
      <div className="space-y-6">
        <div>
          <p className="text-sm text-on-night-soft">Sam, at the café</p>
          <p className="mt-1 text-xl">Hi there! What can I get for you?</p>
        </div>
        <div className="ml-auto w-fit max-w-[88%] rounded-[1.5rem] bg-on-night px-5 py-3.5 text-night">
          <p className="text-sm opacity-75">You</p>
          <p className="mt-0.5 text-lg leading-relaxed">
            I’d like a
            <span aria-hidden="true" className="mx-2 inline-block h-0.5 w-14 -translate-y-1 rounded-full bg-night/30 sm:w-20" />
            <span className="sr-only"> (a long pause) </span>
            flat white, please.
          </p>
        </div>
        <div aria-live="polite" className="min-h-[3.75rem]">
          {stage === "replied" ? (
            <div className="rise">
              <p className="text-sm text-on-night-soft">Sam</p>
              <p className="mt-1 text-xl">Sure. What size would you like?</p>
            </div>
          ) : (
            <p className="pt-3 text-on-night-soft">
              {stage === "waiting" ? "Sam is waiting. Leave it as long as you like." : "Sam is replying…"}
            </p>
          )}
        </div>
      </div>
      <div className="mt-2 flex justify-center border-t border-night-line pt-6">
        <button
          type="button"
          onClick={stage === "replied" ? () => setStage("waiting") : finish}
          className="group flex flex-col items-center gap-2.5 rounded-3xl p-1 font-display text-lg font-semibold"
        >
          <span
            className={`flex size-24 items-center justify-center rounded-full transition-transform duration-150 group-active:scale-95 ${
              stage === "waiting" ? "dot-fill text-white group-hover:scale-[1.04]" : "border-[3px] border-on-night"
            }`}
          >
            {stage === "waiting" ? <Check aria-hidden="true" className="size-10" strokeWidth={2.5} /> : null}
            {stage === "replied" ? <RotateCcw aria-hidden="true" className="size-8" /> : null}
          </span>
          {stage === "waiting" ? "I’m finished" : stage === "replying" ? "Sam’s turn" : "Try it again"}
        </button>
      </div>
    </section>
  );
}
