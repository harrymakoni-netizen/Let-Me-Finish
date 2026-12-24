"use client";

import { Check, Minus } from "lucide-react";
import { useState } from "react";
import { conversationTitle } from "@/lib/content/scenarios";
import { nextStep, stepsFor, type DailyStep } from "@/lib/daily";
import { useApp, useData, useNow, useTx } from "@/lib/hooks";
import { locale, midSentence, msg, t } from "@/lib/i18n";
import type { DailySession, SelfRatings } from "@/lib/types";
import { cx, dayOf, formatDay } from "@/lib/util";
import { Ratings } from "../ratings";
import { Button, ButtonLink, TextButton } from "../ui/button";
import { Band, LinkRow, SectionTitle, titleClass } from "../ui/layout";
import { Arc, Mark } from "../brand";

function greeting(hour: number) {
  if (hour < 5) return [msg("Still up"), msg("Still up, {name}")];
  if (hour < 12) return [msg("Good morning"), msg("Good morning, {name}")];
  if (hour < 18) return [msg("Good afternoon"), msg("Good afternoon, {name}")];
  return [msg("Good evening"), msg("Good evening, {name}")];
}

const STAGE = { prepare: msg("Prepare"), rehearse: msg("Rehearse"), attempt: msg("Do it"), reflect: msg("Look back"), done: msg("Done") };

export function HomeScreen() {
  const tx = useTx();
  const now = useNow();
  const name = useData((d) => d.profile.preferredName);
  const [plain, named] = greeting(now.getHours());
  const day = dayOf(now);
  const session = useData((d) => d.daily.find((s) => s.day === day));
  const active = useData((d) => d.activeConversation);
  const journeys = useData((d) => d.journeys);
  const open = [...journeys]
    .reverse()
    .filter((j) => j.stage !== "done")
    .slice(0, 2);

  return (
    <div>
      <Band className="overflow-hidden lg:pb-20">
        <div className="relative">
          {/* The mark, at full size: your turn, held open. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-0 top-1/2 hidden w-[25rem] -translate-y-1/2 lg:block xl:w-[29rem]"
          >
            <Arc className="w-full text-surface" />
            <span className="absolute -bottom-[14%] left-1/2 aspect-square w-[27%] -translate-x-1/2 rounded-full bg-voice" />
          </div>
          <div className="relative lg:max-w-[38rem]">
            <p className="text-ink-soft">
              {now.toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" })}
            </p>
            <h1 className={cx(titleClass, "mt-2")}>
              {name ? t(named, { name }) : t(plain)}
            </h1>
            {session ? (
              <p className="mt-5 text-lg text-ink-soft sm:text-xl">
                {nextStep(session)
                  ? t("Pick up wherever you like. Any step can be skipped.")
                  : t("That’s today done. Nothing else is expected of you.")}
              </p>
            ) : (
              <StartToday />
            )}
          </div>
        </div>
      </Band>

      {active ? <PickItUp title={conversationTitle(active, tx)} /> : null}

      <div className={cx("grid grid-cols-1 gap-x-16 gap-y-14", session && "lg:grid-cols-[1.45fr_1fr]")}>
        {session ? <TodaySession session={session} /> : null}
        <section aria-labelledby="ahead">
          <SectionTitle id="ahead">{t("Coming up in real life")}</SectionTitle>
          <div className={cx("grid grid-cols-1 gap-3", !session && "md:grid-cols-2")}>
            {open.map((j) => (
              <LinkRow
                key={j.id}
                href={`/journeys/view?id=${j.id}`}
                title={j.title}
                detail={t("Next: {stage}", { stage: midSentence(t(STAGE[j.stage])) })}
                meta={j.targetDate ? formatDay(j.targetDate) : undefined}
              />
            ))}
            {open.length < 2 ? (
              <LinkRow
                href="/journeys?new=1"
                title={open.length ? t("Plan another conversation") : t("Plan a real conversation")}
                detail={t("Prepare, rehearse, do it, look back.")}
              />
            ) : null}
            <LinkRow
              href="/card"
              title={t("A card to show someone")}
              detail={t("Your own words, full screen, for when it’s easier to show than say.")}
            />
          </div>
        </section>
      </div>
    </div>
  );
}

function PickItUp({ title }: { title: string }) {
  return (
    <div className="mb-10 flex flex-wrap items-center justify-between gap-4 rounded-card bg-sea-wash px-5 py-4 sm:px-7">
      <p>
        <span className="block font-semibold">{t("You’re part-way through a conversation.")}</span>
        <span className="text-ink-soft">{t("{scene}. Everything you said is still there.", { scene: title })}</span>
      </p>
      <ButtonLink href="/talk/session?resume=1" size="sm">
        {t("Pick it up")}
      </ButtonLink>
    </div>
  );
}

function StartToday() {
  const startDaily = useApp((s) => s.startDaily);
  const usual = useData((d) => d.profile.sessionLength);
  const options = [
    { length: "short" as const, label: t("Short, 5–10 min") },
    { length: "standard" as const, label: t("Longer, 15–20 min") },
  ].sort((a, b) => Number(b.length === usual) - Number(a.length === usual));
  return (
    <section aria-labelledby="today" className="mt-6">
      <h2 id="today" className="sr-only">
        {t("Today")}
      </h2>
      <p className="max-w-lg text-lg leading-relaxed text-ink-soft sm:text-xl sm:leading-relaxed">
        {t("A few minutes is enough. Check in, try an exercise, have a conversation. Skip any part, stop at any time. There’s no streak to keep.")}
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        {options.map((o, i) => (
          <Button key={o.length} size="lg" variant={i === 0 ? "voice" : "secondary"} onClick={() => startDaily(o.length)}>
            {o.label}
          </Button>
        ))}
      </div>
    </section>
  );
}

function TodaySession({ session }: { session: DailySession }) {
  const setDailyStep = useApp((s) => s.setDailyStep);
  const startDaily = useApp((s) => s.startDaily);
  const steps = stepsFor(session.length);
  const current = nextStep(session);
  const [opened, setOpened] = useState<string | null>(null);
  const openId = opened && session.steps[opened as DailyStep["id"]] === "todo" ? opened : current?.id;

  return (
    <section aria-labelledby="today">
      <h2 id="today" className="mb-5 text-[1.75rem] sm:text-3xl">
        {t("Today")}
      </h2>
      <ol>
        {steps.map((step, i) => (
          <StepRow
            key={step.id}
            step={step}
            status={session.steps[step.id]}
            open={openId === step.id}
            last={i === steps.length - 1}
            onOpen={() => setOpened(step.id)}
            onSet={(status) => {
              setDailyStep(step.id, status);
              setOpened(null);
            }}
          />
        ))}
      </ol>
      {session.length === "short" && !current ? (
        <TextButton className="mt-3" onClick={() => startDaily("standard")}>
          {t("Add two more steps")}
        </TextButton>
      ) : null}
    </section>
  );
}

function StepRow({
  step,
  status,
  open,
  last,
  onOpen,
  onSet,
}: {
  step: DailyStep;
  status: DailySession["steps"][DailyStep["id"]];
  open: boolean;
  last: boolean;
  onOpen: () => void;
  onSet: (status: "todo" | "done" | "skipped") => void;
}) {
  const addCheckIn = useApp((s) => s.addCheckIn);
  const [ratings, setRatings] = useState<SelfRatings>({});
  const settled = status !== "todo";
  const inPlace = !step.href;

  return (
    <li
      className={cx("flex gap-4 border-t border-line py-5 sm:gap-6", last && "border-b", open && !settled && "sm:py-7")}
      aria-current={open ? "step" : undefined}
    >
      <span aria-hidden="true" className="flex h-9 w-11 shrink-0 items-center justify-center">
        {open && !settled ? <Mark className="w-11 text-sea" /> : null}
        <span
          className={cx(
            "flex items-center justify-center rounded-full",
            open && !settled && "hidden",
            !open && !settled && "size-3.5 border-2 border-line-strong",
            status === "done" && "size-8 bg-sea-wash text-sea",
            status === "skipped" && "size-8 bg-sunk text-ink-faint",
          )}
        >
          {status === "done" ? <Check className="size-4" strokeWidth={3} /> : null}
          {status === "skipped" ? <Minus className="size-4" strokeWidth={3} /> : null}
        </span>
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-x-4">
          <div>
            <h3 className={cx("leading-9", open && !settled ? "text-2xl" : "text-xl")}>{t(step.title)}</h3>
            <p className="text-[0.9375rem] text-ink-soft">
              {settled ? (status === "done" ? t("Done") : t("Skipped, which is fine")) : t("{what} About {n} min.", { what: t(step.detail), n: step.minutes })}
            </p>
          </div>
          {settled ? (
            <TextButton onClick={() => onSet("todo")}>
              {t("Undo")}
              <span className="sr-only"> {t(step.title)}</span>
            </TextButton>
          ) : !open ? (
            <TextButton onClick={onOpen}>
              {t("Do this now")}
              <span className="sr-only">: {t(step.title)}</span>
            </TextButton>
          ) : null}
        </div>

        {open && !settled ? (
          <div className="rise mt-4">
            {inPlace ? (
              <div className="mb-6">
                <Ratings about="today" value={ratings} onChange={setRatings} />
              </div>
            ) : null}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              {step.href ? (
                <ButtonLink href={step.href}>{t(step.action ?? "")}</ButtonLink>
              ) : (
                <Button
                  onClick={() => {
                    if (Object.keys(ratings).length > 0) addCheckIn(ratings);
                    setRatings({});
                    onSet("done");
                  }}
                >
                  {t("Save")}
                </Button>
              )}
              {/* On a phone these take a line of their own, lined up with the button above. */}
              <div className={cx("flex flex-wrap", step.href && "max-sm:-ml-5 max-sm:w-full")}>
                {step.href ? (
                  <Button variant="quiet" onClick={() => onSet("done")}>
                    {t("Mark as done")}
                  </Button>
                ) : null}
                <Button variant="quiet" onClick={() => onSet("skipped")}>
                  {t("Skip")}
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </li>
  );
}
