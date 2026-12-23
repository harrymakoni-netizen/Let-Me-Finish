"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CONSENTS } from "@/lib/consent";
import { guessLocaleDefaults } from "@/lib/data";
import { useApp, useHydrated, useTx } from "@/lib/hooks";
import { Stopped } from "./brand";
import {
  ExperiencesField,
  GoalsField,
  LengthField,
  ModeField,
  NameField,
  RegionField,
  SituationsField,
  TermField,
} from "./profile-fields";
import { Button } from "./ui/button";
import { Track } from "./ui/layout";

const STEPS = ["Before we begin", "What you want", "About you", "Ready"] as const;

export function Onboarding() {
  const router = useRouter();
  const hydrated = useHydrated();
  const store = useApp();
  const tx = useTx();
  const [step, setStep] = useState(0);
  const [adult, setAdult] = useState(false);
  const [agree, setAgree] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  // Each step is a new page to a screen reader: start at its heading.
  useEffect(() => {
    if (!moved.current) return;
    window.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  if (!hydrated)
    return (
      <p role="status" className="text-ink-soft">
        Getting things ready…
      </p>
    );

  const go = (to: number) => {
    moved.current = true;
    setStep(to);
  };
  const leaveFor = (href: string) => {
    store.completeOnboarding();
    router.push(href);
  };
  const title = (text: string, lead: string) => (
    <div>
      <h1 ref={heading} tabIndex={-1} className="text-[min(2.5rem,13vw)] outline-none sm:text-6xl">
        <Stopped>{text}</Stopped>
      </h1>
      <p className="mt-4 max-w-xl text-lg leading-relaxed text-ink-soft">{lead}</p>
    </div>
  );

  return (
    <div className="mx-auto max-w-3xl">
      <Track stages={STEPS} current={step} className="mb-10 max-sm:[&_li>span:last-child]:sr-only" />

      {step === 0 ? (
        <section className="space-y-8">
          {title("Before we begin", "Two quick things. There’s no voice sample, and nothing here is timed.")}
          <div className="space-y-3">
            <CheckRow checked={adult} onChange={setAdult}>
              I’m 18 or over.
            </CheckRow>
            <CheckRow checked={agree} onChange={setAgree}>
              I understand Let Me Finish is a practice companion. It isn’t a medical service, a diagnosis or a treatment.
            </CheckRow>
          </div>
          <details>
            <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-iris">
              What happens to my information
            </summary>
            <ul className="mt-1 max-w-xl list-disc space-y-1.5 pl-5 text-ink-soft">
              {CONSENTS.core.details.map((d) => (
                <li key={d}>{tx(d)}</li>
              ))}
              <li>The microphone and the AI partner are each asked about separately, only if you choose to use them.</li>
            </ul>
          </details>
          <Button
            size="lg"
            disabled={!adult || !agree}
            onClick={() => {
              // Only guess once: coming back to this step must not undo their choices.
              if (!store.data.ageConfirmedAt) store.updateProfile(guessLocaleDefaults(navigator.language));
              store.confirmAge();
              store.setConsent("core", true);
              go(1);
            }}
          >
            Continue
          </Button>
        </section>
      ) : null}

      {step === 1 ? (
        <section className="space-y-10">
          {title("What you want", "This shapes what you see first. Skip anything, and change it later in Settings.")}
          <GoalsField />
          <SituationsField />
          <Buttons onBack={() => go(0)} onNext={() => go(2)} />
        </section>
      ) : null}

      {step === 2 ? (
        <section className="space-y-10">
          {title("About you", "It all stays on this device. Leave anything blank.")}
          <div className="grid grid-cols-1 items-end gap-6 md:grid-cols-2">
            <NameField />
            <RegionField />
          </div>
          <TermField />
          <ExperiencesField />
          <ModeField />
          <LengthField />
          <Buttons onBack={() => go(1)} onNext={() => go(3)} />
        </section>
      ) : null}

      {step === 3 ? (
        <section className="space-y-8">
          {title("You’re set", "Try a first hello. It takes about ninety seconds, and nothing is measured or scored. Or look around first.")}
          <div className="flex flex-wrap gap-2">
            <Button size="lg" onClick={() => leaveFor("/talk/session?scenario=first-hello")}>
              Try a first hello
            </Button>
            <Button size="lg" variant="secondary" onClick={() => leaveFor("/home")}>
              Look around first
            </Button>
          </div>
        </section>
      ) : null}
    </div>
  );
}

function Buttons({ onBack, onNext }: { onBack: () => void; onNext: () => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button size="lg" onClick={onNext}>
        Continue
      </Button>
      <Button variant="quiet" size="lg" onClick={onBack}>
        Back
      </Button>
    </div>
  );
}

function CheckRow({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label
      className={`flex min-h-16 cursor-pointer items-start gap-4 rounded-field border bg-surface px-5 py-5 text-lg leading-snug transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-focus ${
        checked ? "border-iris" : "border-line-strong hover:border-ink"
      }`}
    >
      <input type="checkbox" className="mt-0.5 size-5 shrink-0" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{children}</span>
    </label>
  );
}
