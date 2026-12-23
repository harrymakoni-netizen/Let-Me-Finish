"use client";

import { Check, Minus } from "lucide-react";
import { useState } from "react";
import { getScenario } from "@/lib/content/scenarios";
import { nextStep, stepsFor, type DailyStep } from "@/lib/daily";
import { useApp, useData, useNow, useTx } from "@/lib/hooks";
import type { DailySession, SelfRatings } from "@/lib/types";
import { cx, dayOf, formatDay } from "@/lib/util";
import { Stopped } from "../brand";
import { Ratings } from "../ratings";
import { Button, ButtonLink, TextButton } from "../ui/button";
import { LinkRow, SectionTitle } from "../ui/layout";

function greeting(hour: number) {
  if (hour < 5) return "Still up";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

const STAGE = { prepare: "Prepare", rehearse: "Rehearse", attempt: "Do it", reflect: "Reflect", done: "Done" };

export function HomeScreen() {
  const now = useNow();
  const name = useData((d) => d.profile.preferredName);
  const day = dayOf(now);
  const session = useData((d) => d.daily.find((s) => s.day === day));
  const active = useData((d) => d.activeConversation);
  const journeys = useData((d) => d.journeys);
  const open = [...journeys].reverse().filter((j) => j.stage !== "done").slice(0, 2);

  return (
    <div>
      <header className="mb-8 sm:mb-10">
        <p className="text-ink-soft">
          {now.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}
        </p>
        <h1 className="mt-1 break-words text-[min(2.5rem,13vw)] sm:text-6xl">
          <Stopped>{`${greeting(now.getHours())}${name ? `, ${name}` : ""}`}</Stopped>
        </h1>
      </header>

      {active ? <PickItUp title={active.custom?.title ?? getScenario(active.scenarioId)?.title ?? "Your conversation"} /> : null}

      {session ? <TodaySession session={session} /> : <StartToday />}

      <section aria-labelledby="ahead" className="mt-12">
        <SectionTitle id="ahead">Coming up in real life</SectionTitle>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {open.map((j) => (
            <LinkRow
              key={j.id}
              href={`/journeys/view?id=${j.id}`}
              title={j.title}
              detail={`Next: ${STAGE[j.stage].toLowerCase()}`}
              meta={j.targetDate ? formatDay(j.targetDate) : undefined}
            />
          ))}
          {open.length < 2 ? (
            <LinkRow
              href="/journeys?new=1"
              title={open.length ? "Plan another conversation" : "Plan a real conversation"}
              detail="Prepare, rehearse, do it, look back."
            />
          ) : null}
          {open.length === 0 ? (
            <LinkRow href="/card" title="A card to show someone" detail="Your own words, full screen, for when it’s easier to show than say." />
          ) : null}
        </div>
      </section>
    </div>
  );
}

function PickItUp({ title }: { title: string }) {
  const tx = useTx();
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-4 rounded-card bg-iris-wash px-5 py-4 sm:px-7">
      <p>
        <span className="block font-semibold">You’re part-way through a conversation.</span>
        <span className="text-ink-soft">{tx(title)}. Everything you said is still there.</span>
      </p>
      <ButtonLink href="/talk/session?resume=1" size="sm">
        Pick it up
      </ButtonLink>
    </div>
  );
}

function StartToday() {
  const startDaily = useApp((s) => s.startDaily);
  const usual = useData((d) => d.profile.sessionLength);
  const options = [
    { length: "short" as const, label: "Short, 5–10 min" },
    { length: "standard" as const, label: "Longer, 15–20 min" },
  ].sort((a, b) => Number(b.length === usual) - Number(a.length === usual));
  return (
    <section aria-labelledby="today" className="relative overflow-hidden rounded-card bg-night px-6 py-9 text-on-night sm:px-12 sm:py-14">
      {/* You, with the whole room to yourself. */}
      <span
        aria-hidden="true"
        className="dot-fill absolute -bottom-24 -right-20 size-64 rounded-full max-sm:opacity-60 sm:-bottom-28 sm:-right-16 sm:size-96"
      />
      <div className="relative max-w-lg">
        <h2 id="today" className="text-[2rem] sm:text-[2.75rem]">
          A few minutes is enough.
        </h2>
        <p className="mt-4 max-w-md text-lg leading-relaxed text-on-night-soft">
          Check in, try an exercise, have a conversation. Skip any part, stop at any time. There’s no streak to keep.
        </p>
        <div className="mt-8 flex flex-col items-start gap-3">
          {options.map((o, i) => (
            <Button
              key={o.length}
              size="lg"
              variant={i === 0 ? "night" : "quiet"}
              className={i === 0 ? undefined : "border border-night-line bg-night text-on-night hover:bg-night-raised"}
              onClick={() => startDaily(o.length)}
            >
              {o.label}
            </Button>
          ))}
        </div>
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
    <section aria-labelledby="today" className="rounded-card bg-surface p-5 sm:p-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <h2 id="today" className="text-2xl">
          {current ? "Today" : "That’s today done"}
        </h2>
        <p className="text-ink-soft">{current ? "Any step can be skipped." : "Nothing else is expected of you."}</p>
      </div>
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
        <TextButton className="mt-2" onClick={() => startDaily("standard")}>
          Add two more steps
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
    <li className={cx("relative flex gap-4 sm:gap-5", !last && "pb-7")} aria-current={open ? "step" : undefined}>
      {!last ? (
        <span aria-hidden="true" className={cx("absolute bottom-0 left-[0.9375rem] top-8 w-0.5", settled ? "bg-iris" : "bg-line")} />
      ) : null}
      <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center">
        <span
          className={cx(
            "flex items-center justify-center rounded-full",
            open && !settled && "size-8 bg-iris",
            !open && !settled && "size-4 border-2 border-line-strong",
            status === "done" && "size-8 bg-iris-wash text-iris",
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
            <h3 className="text-lg leading-8">{step.title}</h3>
            <p className="text-[0.9375rem] text-ink-soft">
              {settled ? (status === "done" ? "Done" : "Skipped, which is fine") : `${step.detail} About ${step.minutes} min.`}
            </p>
          </div>
          {settled ? (
            <TextButton onClick={() => onSet("todo")}>
              Undo<span className="sr-only"> {step.title}</span>
            </TextButton>
          ) : !open ? (
            <TextButton onClick={onOpen}>
              Do this now<span className="sr-only">: {step.title}</span>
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
                <>
                  <ButtonLink href={step.href}>{step.action}</ButtonLink>
                  <Button variant="quiet" onClick={() => onSet("done")}>
                    Mark as done
                  </Button>
                </>
              ) : (
                <Button
                  onClick={() => {
                    if (Object.keys(ratings).length > 0) addCheckIn(ratings);
                    setRatings({});
                    onSet("done");
                  }}
                >
                  Save
                </Button>
              )}
              <Button variant="quiet" onClick={() => onSet("skipped")}>
                Skip
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </li>
  );
}
