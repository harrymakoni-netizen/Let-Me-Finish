"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CONSENTS } from "@/lib/consent";
import { guessLocaleDefaults } from "@/lib/data";
import { useApp, useHydrated, useLanding, useTx } from "@/lib/hooks";
import { msg, t } from "@/lib/i18n";
import type { AgeGroup } from "@/lib/types";
import { cx } from "@/lib/util";
import { AGES, GROWN_UP_CONFIRMS } from "./age";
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
import { SceneArt } from "./scene-art";
import { Button } from "./ui/button";
import { CheckRow } from "./ui/form";
import { Band, Callout, Track, titleClass } from "./ui/layout";

const STEPS = [msg("Who it’s for"), msg("What you want"), msg("About you"), msg("Ready")] as const;
const CHILD_STEPS = [msg("Who it’s for"), msg("About your child"), msg("Ready")] as const;

export function Onboarding() {
  const router = useRouter();
  const hydrated = useHydrated();
  const store = useApp();
  const tx = useTx();
  const [step, setStep] = useState(0);
  // Already chosen if they have been here before and come back.
  const [age, setAge] = useState<AgeGroup | undefined>();
  const [grownUp, setGrownUp] = useState(false);
  const [agree, setAgree] = useState(false);
  const heading = useLanding(step);

  if (!hydrated)
    return (
      <p role="status" className="py-10 text-ink-soft">
        {t("Getting things ready…")}
      </p>
    );

  const child = age === "child";
  const steps = child ? CHILD_STEPS : STEPS;
  const last = steps.length - 1;

  const leaveFor = (href: string) => {
    store.completeOnboarding();
    router.push(href);
  };
  const title = (text: string, lead: string) => (
    <Band>
      <Track
        stages={steps.map((s) => t(s))}
        current={step}
        className="mb-10 max-w-lg max-sm:[&_li>span:last-child]:sr-only sm:mb-14"
      />
      <h1 ref={heading} tabIndex={-1} className={`${titleClass} outline-none`}>
        {text}
      </h1>
      <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-soft sm:text-xl sm:leading-relaxed">{lead}</p>
    </Band>
  );

  if (step === 0)
    return (
      <section>
        {title(t("Who is this for?"), t("So the scenes, the words and the help all fit. You can change it later."))}
        <div className="max-w-3xl space-y-8">
          <WhoCards value={age} onChange={setAge} />
          {age === "teen" ? (
            <Callout tone="info">
              <p>{t("If you’re under 16, tell a parent or carer that you’re using this. It’s good for someone to know.")}</p>
            </Callout>
          ) : null}
          <div className="space-y-3">
            {child ? (
              <CheckRow checked={grownUp} onChange={setGrownUp}>
                {t(GROWN_UP_CONFIRMS)}
              </CheckRow>
            ) : null}
            <CheckRow checked={agree} onChange={setAgree}>
              {t("I understand Let Me Finish is a practice companion. It isn’t a medical service, a diagnosis or a treatment.")}
            </CheckRow>
          </div>
          <details>
            <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-sea">
              {t("What happens to my information")}
            </summary>
            <ul className="mt-1 max-w-xl list-disc space-y-1.5 pl-5 text-ink-soft">
              {CONSENTS.core.details.map((d) => (
                <li key={d}>{tx(d)}</li>
              ))}
              <li>
                {child
                  ? t("In the part for children there is no microphone, no typing and no AI. Nothing your child says is heard or kept.")
                  : age === "teen"
                    ? t("The microphone is asked about separately, only if you choose to use it. The AI partner is only for adults.")
                    : t("The microphone and the AI partner are each asked about separately, only if you choose to use them.")}
              </li>
            </ul>
          </details>
          <Button
            size="lg"
            disabled={!age || !agree || (child && !grownUp)}
            onClick={() => {
              if (!age) return;
              // Only guess once: coming back to this step must not undo their choices.
              if (!store.data.ageConfirmedAt) store.updateProfile(guessLocaleDefaults(navigator.language));
              store.setAgeGroup(age, grownUp);
              store.setConsent("core", true);
              setStep(1);
            }}
          >
            {t("Continue")}
          </Button>
        </div>
      </section>
    );

  if (step === last)
    return (
      <section>
        {child
          ? title(
              t("You’re both set"),
              t("Everything is read out loud. Your child says their part, then presses the big pink button. If you can, sit with them the first time."),
            )
          : title(
              t("You’re set"),
              t("Try a first hello. It takes about ninety seconds, and nothing is measured or scored. Or look around first."),
            )}
        <div className="flex flex-wrap gap-2">
          <Button
            size="lg"
            onClick={() => leaveFor(child ? "/talk/session?scenario=playground-hello" : "/talk/session?scenario=first-hello")}
          >
            {child ? t("Try the first one together") : t("Try a first hello")}
          </Button>
          <Button size="lg" variant="secondary" onClick={() => leaveFor("/home")}>
            {t("Look around first")}
          </Button>
        </div>
      </section>
    );

  if (child)
    return (
      <section className="space-y-10">
        {title(t("About your child"), t("It all stays on this device. Leave anything blank."))}
        <div className="grid max-w-3xl grid-cols-1 items-end gap-6 md:grid-cols-2">
          <NameField label={t("What should we call them?")} />
          <RegionField />
        </div>
        <TermField />
        <Buttons onBack={() => setStep(0)} onNext={() => setStep(last)} />
      </section>
    );

  if (step === 1)
    return (
      <section className="space-y-10">
        {title(t("What you want"), t("This shapes what you see first. Skip anything, and change it later in Settings."))}
        <div className="max-w-3xl space-y-10">
          <GoalsField />
          <SituationsField />
        </div>
        <Buttons onBack={() => setStep(0)} onNext={() => setStep(2)} />
      </section>
    );

  return (
    <section className="space-y-10">
      {title(t("About you"), t("It all stays on this device. Leave anything blank."))}
      <div className="max-w-3xl space-y-10">
        <div className="grid grid-cols-1 items-end gap-6 md:grid-cols-2">
          <NameField />
          <RegionField />
        </div>
        <TermField />
        <ExperiencesField />
        <ModeField />
        <LengthField />
      </div>
      <Buttons onBack={() => setStep(1)} onNext={() => setStep(last)} />
    </section>
  );
}

/** Three windows, one for each kind of person this is for. */
function WhoCards({ value, onChange }: { value: AgeGroup | undefined; onChange: (next: AgeGroup) => void }) {
  return (
    <fieldset>
      <legend className="sr-only">{t("Who is this for?")}</legend>
      <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        {AGES.map((a) => {
          const checked = value === a.id;
          return (
            <label
              key={a.id}
              className={cx(
                "group flex cursor-pointer items-center gap-4 rounded-card border-2 p-4 transition-colors sm:flex-col sm:items-stretch sm:gap-5 sm:p-5",
                "has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-focus",
                checked ? "border-sea bg-ground shadow-lift" : "border-transparent bg-surface hover:border-line-strong",
              )}
            >
              <SceneArt
                scenario={{ id: `for-${a.id}`, channel: "in_person", role: "friend" }}
                className="aspect-[5/3] w-26 shrink-0 max-[22rem]:hidden sm:w-full"
              />
              <span className="flex min-w-0 flex-1 items-start gap-3">
                <input
                  type="radio"
                  name="who"
                  className="mt-1 size-5 shrink-0"
                  checked={checked}
                  onChange={() => onChange(a.id)}
                />
                <span>
                  <span className="block font-display text-xl font-semibold leading-snug">{t(a.title)}</span>
                  <span className="mt-1 block text-[0.9375rem] leading-snug text-ink-soft">{t(a.detail)}</span>
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function Buttons({ onBack, onNext }: { onBack: () => void; onNext: () => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button size="lg" onClick={onNext}>
        {t("Continue")}
      </Button>
      <Button variant="quiet" size="lg" onClick={onBack}>
        {t("Back")}
      </Button>
    </div>
  );
}
