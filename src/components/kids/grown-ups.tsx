"use client";

import Link from "next/link";
import { useState, type ReactNode, type Ref } from "react";
import { useApp, useData, useLanding, useTx } from "@/lib/hooks";
import { msg, t } from "@/lib/i18n";
import { conversationTitle } from "@/lib/content/scenarios";
import { supportFor } from "@/lib/content/support";
import type { Felt } from "@/lib/types";
import { formatDay } from "@/lib/util";
import { AgeSection } from "../age";
import { NameField, RegionField, TermField } from "../profile-fields";
import { Display, Section, Voices, YourData } from "../screens/settings";
import { ContactList } from "../support-panel";
import { Button } from "../ui/button";
import { Dialog } from "../ui/dialog";
import { TextInput, Toggle } from "../ui/form";
import { Callout, PageHeader } from "../ui/layout";

/** Once a grown-up is in, they stay in for a while, whichever page they come back from. */
const STAYS_OPEN_MS = 15 * 60_000;
let openUntil = 0;

export function GrownUps() {
  const [open, setOpen] = useState(() => Date.now() < openUntil);
  const heading = useLanding(open ? "in" : "out");
  if (open) return <Inside heading={heading} />;
  return (
    <Question
      heading={heading}
      onAnswer={() => {
        openUntil = Date.now() + STAYS_OPEN_MS;
        setOpen(true);
      }}
    />
  );
}

/** Two numbers a young child is unlikely to know the answer to yet. */
function sum() {
  const pick = () => 6 + Math.floor(Math.random() * 4);
  return { a: pick(), b: pick() };
}

function Question({ heading, onAnswer }: { heading: Ref<HTMLHeadingElement>; onAnswer: () => void }) {
  const [{ a, b }, setSum] = useState(sum);
  const [answer, setAnswer] = useState("");
  const [wrong, setWrong] = useState(false);
  return (
    <div>
      <PageHeader titleRef={heading} title={t("For grown-ups")} lead={t("This part is for parents, carers and teachers.")} />
      <form
        className="max-w-sm space-y-5 rounded-card bg-surface p-6 sm:p-8"
        onSubmit={(e) => {
          e.preventDefault();
          if (Number(answer) === a * b) return onAnswer();
          setWrong(true);
          setAnswer("");
          setSum(sum());
        }}
      >
        <TextInput
          label={t("What is {a} × {b}?", { a, b })}
          inputMode="numeric"
          autoComplete="off"
          maxLength={3}
          value={answer}
          onChange={(e) => setAnswer(e.target.value.replace(/\D/g, ""))}
        />
        <p role="status" className="font-semibold empty:hidden">
          {wrong ? t("Not quite. Here’s another one.") : ""}
        </p>
        <Button type="submit" block disabled={!answer}>
          {t("Go in")}
        </Button>
        <p className="text-[0.9375rem] text-ink-soft">{t("It isn’t a lock. It only keeps small fingers out of the settings.")}</p>
      </form>
    </div>
  );
}

const TIPS: { title: string; detail: string }[] = [
  {
    title: msg("Slow your own talking down"),
    detail: msg("Leave a moment before you answer. It shows there’s time, without telling them to hurry or to slow down."),
  },
  {
    title: msg("Let them finish"),
    detail: msg("Try not to say the word for them, even when you know what it is."),
  },
  {
    title: msg("Leave out “slow down” and “take a breath”"),
    detail: msg("It’s kindly meant, but it can make talking feel like a test."),
  },
  {
    title: msg("Listen to what, not how"),
    detail: msg("Keep looking at them the way you always do, and answer what they said."),
  },
  {
    title: msg("Take turns as a family"),
    detail: msg("When everyone waits for their turn, nobody has to fight for one."),
  },
  {
    title: msg("Make a little time for just the two of you"),
    detail: msg("Five minutes will do. They choose what you play, and you follow."),
  },
];

const FELT: Record<Felt, string> = { good: msg("Felt good"), okay: msg("Felt okay"), hard: msg("Felt hard") };

function Inside({ heading }: { heading: Ref<HTMLHeadingElement> }) {
  const tx = useTx();
  const region = useData((d) => d.profile.region);
  return (
    <div>
      <PageHeader
        titleRef={heading}
        title={t("For grown-ups")}
        lead={tx("What this part of the app does, what helps a child who {stammers}, and all the settings.")}
      />
      <div className="space-y-4">
        <Section id="helps" title={t("What helps")}>
          <ul className="grid grid-cols-1 gap-x-10 gap-y-6 md:grid-cols-2">
            {TIPS.map((tip) => (
              <li key={tip.title}>
                <h3 className="text-lg">{t(tip.title)}</h3>
                <p className="mt-1 text-ink-soft">{t(tip.detail)}</p>
              </li>
            ))}
          </ul>
          <Callout tone="info" className="mt-8">
            <p>
              {tx(
                "Nothing you did caused it. {Stammering} usually begins between two and five, often runs in families, and isn’t brought on by parents.",
              )}
            </p>
            <p>{tx("If you’re worried, or your child is, you can ask for a {therapist} at any time.")}</p>
          </Callout>
          <h3 className="mb-3 mt-8 text-lg">{t("Who to ask")}</h3>
          <ContactList contacts={supportFor(region).stammering} onCard />
        </Section>

        <Section id="about" title={t("What this is, and isn’t")}>
          <ul className="max-w-prose list-disc space-y-2.5 pl-5 marker:text-voice-art">
            <Fact>
              {t("Pretend conversations, talking games and short stories. Everything is read aloud by voices a computer made.")}
            </Fact>
            <Fact>
              {t(
                "Nothing listens. The microphone is never used, nothing is typed, and there is no AI. Every line was written in advance, so your child can’t be told anything we haven’t.",
              )}
            </Fact>
            <Fact>{t("Nothing about how your child speaks is measured, scored or praised.")}</Fact>
            <Fact>{t("It isn’t therapy, and it works best with you beside them.")}</Fact>
            <Fact>{t("The app saves which ones they tried, and how they said it felt. That stays on this device.")}</Fact>
          </ul>
          <Callout tone="warn" className="mt-6" title={t("Awaiting clinical review")}>
            <p>
              {tx("No {therapist} has checked these scenes and stories yet. If something doesn’t suit your child, leave it out.")}
            </p>
          </Callout>
        </Section>

        <Tried />

        <Section id="you" title={t("Your child")}>
          <div className="space-y-8">
            <div className="grid grid-cols-1 items-end gap-6 md:grid-cols-2">
              <NameField label={t("What should Dot call your child?")} />
              <RegionField />
            </div>
            <TermField />
            <AgeSection />
          </div>
        </Section>
        <Voices>
          <Ringing />
        </Voices>
        <Display />
        <YourData />
        <p className="px-1 pt-4 text-[0.9375rem] text-ink-soft">
          {t("Let Me Finish isn’t a medical service and hasn’t been clinically validated.")}{" "}
          <Link href="/privacy" className="font-semibold text-sea underline underline-offset-4">
            {t("How your data is handled")}
          </Link>
        </p>
      </div>
    </div>
  );
}

function Fact({ children }: { children: ReactNode }) {
  return <li className="pl-1">{children}</li>;
}

function Ringing() {
  const sounds = useData((d) => d.settings.voice.sounds);
  const update = useApp((s) => s.updateVoice);
  return <Toggle label={t("Ringing sound for phone scenes")} checked={sounds} onChange={(next) => update({ sounds: next })} />;
}

/** What they've had a go at. Only what a parent sitting beside them would have seen anyway. */
function Tried() {
  const tx = useTx();
  const roleplays = useData((d) => d.roleplays);
  const remove = useApp((s) => s.deleteRoleplay);
  const [confirm, setConfirm] = useState(false);
  const recent = [...roleplays].reverse().slice(0, 8);
  return (
    <Section id="tried" title={t("What they’ve tried")}>
      {recent.length === 0 ? (
        <p className="text-ink-soft">{t("Nothing yet. Pick one together, and let your child choose.")}</p>
      ) : (
        <>
          <ul className="divide-y divide-line">
            {recent.map((r) => (
              <li key={r.id} className="flex flex-wrap items-baseline justify-between gap-x-6 py-3 first:pt-0">
                <span className="font-semibold">{conversationTitle(r, tx)}</span>
                <span className="text-[0.9375rem] text-ink-soft">
                  {[formatDay(r.endedAt), r.felt && t(FELT[r.felt])].filter(Boolean).join(" · ")}
                </span>
              </li>
            ))}
          </ul>
          <Button variant="secondary" size="sm" className="mt-4" onClick={() => setConfirm(true)}>
            {t("Clear this list")}
          </Button>
        </>
      )}
      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title={t("Clear this list?")}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(false)}>
              {t("Keep it")}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                for (const r of roleplays) remove(r.id);
                setConfirm(false);
              }}
            >
              {t("Clear it")}
            </Button>
          </>
        }
      >
        <p>{t("Everything they’ve tried is removed from this device. It can’t be undone.")}</p>
      </Dialog>
    </Section>
  );
}
