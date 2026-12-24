"use client";

import { Check, Plus } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { RATING_ITEMS, RATING_ORDER, SUPPORT_OPTIONS, labelFor } from "@/lib/content/options";
import { SCENARIOS, getScenario, suits } from "@/lib/content/scenarios";
import { useApp, useData, useTx } from "@/lib/hooks";
import { count, msg, t } from "@/lib/i18n";
import { suggestNextSteps } from "@/lib/journey";
import type { Journey, SelfRatings } from "@/lib/types";
import { formatDay } from "@/lib/util";
import Link from "next/link";
import { rich } from "../language";
import { Ratings } from "../ratings";
import { Button, ButtonLink, TextButton } from "../ui/button";
import { Dialog } from "../ui/dialog";
import { ChoiceCards, ChoiceChips, Select, TextArea, TextInput } from "../ui/form";
import { Callout, Card, NotHere, PageHeader, SectionTitle, Track } from "../ui/layout";

const STAGES = ["prepare", "rehearse", "attempt", "reflect", "done"] as const;
const STOPS = [msg("Prepare"), msg("Rehearse"), msg("Do it"), msg("Look back")];

export function JourneyList() {
  const params = useSearchParams();
  const journeys = useData((d) => d.journeys);
  const [creating, setCreating] = useState(params.get("new") === "1");
  const open = [...journeys].reverse().filter((j) => j.stage !== "done");
  const done = [...journeys].reverse().filter((j) => j.stage === "done");
  const showForm = creating || journeys.length === 0;

  return (
    <div>
      <PageHeader
        title={t("Journeys")}
        lead={t("Take one real conversation that matters to you from first thought to done. Success is taking part, not sounding a certain way.")}
        actions={
          showForm ? null : (
            <Button icon={<Plus aria-hidden="true" className="size-5" />} onClick={() => setCreating(true)}>
              {t("New journey")}
            </Button>
          )
        }
      />
      {showForm ? <NewJourney onCancel={journeys.length ? () => setCreating(false) : undefined} /> : null}
      {open.length ? (
        <ul className="grid grid-cols-1 gap-3">
          {open.map((j) => (
            <li key={j.id}>
              <JourneyRow j={j} />
            </li>
          ))}
        </ul>
      ) : null}
      {done.length ? (
        <section className="mt-12" aria-labelledby="done">
          <SectionTitle id="done">{t("Behind you")}</SectionTitle>
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {done.map((j) => (
              <li key={j.id}>
                <Link href={`/journeys/view?id=${j.id}`} className="flex h-full items-start gap-3 rounded-card bg-surface p-5 transition-colors hover:bg-sea-wash">
                  <Check aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-sea" strokeWidth={3} />
                  <span className="min-w-0">
                    <span className="block break-words font-display text-lg font-semibold leading-snug">{j.title}</span>
                    <span className="mt-1 block text-[0.9375rem] text-ink-soft">
                      {j.attempt?.outcome === "partly" ? t("You did part of it") : t("You did it")}, {formatDay(j.attempt?.at ?? j.updatedAt)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function JourneyRow({ j }: { j: Journey }) {
  return (
    <Link
      href={`/journeys/view?id=${j.id}`}
      className="grid grid-cols-1 items-center gap-6 rounded-card bg-surface p-5 transition-colors duration-200 hover:bg-sea-wash sm:p-8 md:grid-cols-[1fr_1.1fr] md:gap-10"
    >
      <span className="min-w-0">
        <span className="block break-words font-display text-2xl font-semibold leading-snug">{j.title}</span>
        {j.targetDate ? <span className="mt-1 block text-ink-soft">{formatDay(j.targetDate)}</span> : null}
      </span>
      <Track stages={STOPS.map((s) => t(s))} current={STAGES.indexOf(j.stage)} />
    </Link>
  );
}

function NewJourney({ onCancel }: { onCancel?: () => void }) {
  const router = useRouter();
  const tx = useTx();
  const createJourney = useApp((s) => s.createJourney);
  const scenes = useData((d) => d.scenes);
  const age = useData((d) => d.profile.ageGroup);
  const [title, setTitle] = useState("");
  const [scene, setScene] = useState("");
  const [date, setDate] = useState("");

  return (
    <Card className="mb-6 sm:p-9">
      <h2 className="text-2xl">{t("Which conversation?")}</h2>
      <form
        className="mt-5 space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          const own = scenes.find((s) => `own:${s.id}` === scene);
          const id = createJourney({
            title,
            scenarioId: own ? undefined : scene || undefined,
            custom: own
              ? { title: own.title, partner: own.partner, setting: own.setting, aim: own.aim, channel: own.channel, whoStarts: own.whoStarts }
              : undefined,
            targetDate: date || undefined,
          });
          router.push(`/journeys/view?id=${id}`);
        }}
      >
        <TextInput
          label={t("In your own words")}
          hint={t("For example: ask a question in Thursday’s seminar")}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={140}
        />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Select label={t("A scene to rehearse it with")} value={scene} onChange={(e) => setScene(e.target.value)}>
            <option value="">{t("Make one from my words")}</option>
            {scenes.length ? (
              <optgroup label={t("Your own scenes")}>
                {scenes.map((s) => (
                  <option key={s.id} value={`own:${s.id}`}>
                    {s.title}
                  </option>
                ))}
              </optgroup>
            ) : null}
            <optgroup label={t("Ready-made scenes")}>
              {SCENARIOS.filter((s) => suits(s, age)).map((s) => (
                <option key={s.id} value={s.id}>
                  {tx(s.title)}
                </option>
              ))}
            </optgroup>
          </Select>
          <TextInput label={t("When is it?")} optional type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" size="lg" disabled={!title.trim()}>
            {t("Start preparing")}
          </Button>
          {onCancel ? (
            <Button size="lg" variant="quiet" onClick={onCancel}>
              {t("Not now")}
            </Button>
          ) : null}
        </div>
      </form>
    </Card>
  );
}

export function JourneyView() {
  const id = useSearchParams().get("id") ?? "";
  const j = useData((d) => d.journeys.find((x) => x.id === id));
  if (!j)
    return (
      <NotHere title={t("That journey isn’t here")} action={<ButtonLink href="/journeys">{t("See your journeys")}</ButtonLink>}>
        {t("It may have been deleted, or saved on another device.")}
      </NotHere>
    );
  return <JourneyFlow key={j.id} j={j} />;
}

function JourneyFlow({ j }: { j: Journey }) {
  const router = useRouter();
  const tx = useTx();
  const deleteJourney = useApp((s) => s.deleteJourney);
  const setStage = useApp((s) => s.setJourneyStage);
  const [confirm, setConfirm] = useState(false);
  const scenario = j.scenarioId ? getScenario(j.scenarioId) : undefined;
  const scene = j.custom?.title ?? (scenario ? tx(scenario.title) : undefined);
  const previous = STAGES[STAGES.indexOf(j.stage) - 1];

  return (
    <div className="max-w-3xl">
      <PageHeader
        title={j.title}
        back={{ href: "/journeys", label: t("Journeys") }}
        lead={[j.targetDate ? formatDay(j.targetDate) : null, scene ? t("Rehearsing with “{scene}”", { scene }) : null].filter(Boolean).join(". ") || undefined}
      >
        <Track stages={STOPS.map((s) => t(s))} current={STAGES.indexOf(j.stage)} className="mt-10 max-w-xl" />
      </PageHeader>

      {j.stage === "prepare" ? <Prepare j={j} /> : null}
      {j.stage === "rehearse" ? <Rehearse j={j} /> : null}
      {j.stage === "attempt" ? <Attempt j={j} /> : null}
      {j.stage === "reflect" ? <Reflect j={j} /> : null}
      {j.stage === "done" ? <Done j={j} /> : null}

      <div className="mt-6 flex flex-wrap items-center gap-x-6 px-1">
        {previous && j.stage !== "done" ? (
          <TextButton onClick={() => setStage(j.id, previous)}>{t("Go back a step")}</TextButton>
        ) : null}
        <TextButton className="text-ink-soft" onClick={() => setConfirm(true)}>
          {t("Delete this journey")}
        </TextButton>
      </div>
      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title={t("Delete this journey?")}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(false)}>
              {t("Keep it")}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                deleteJourney(j.id);
                router.push("/journeys");
              }}
            >
              {t("Delete it")}
            </Button>
          </>
        }
      >
        <p>{t("Your plan and anything you wrote looking back will be removed from this device. It can’t be undone.")}</p>
      </Dialog>
    </div>
  );
}

function Prepare({ j }: { j: Journey }) {
  const tx = useTx();
  const updateJourney = useApp((s) => s.updateJourney);
  const setStage = useApp((s) => s.setJourneyStage);
  const [plan, setPlan] = useState(j.plan);
  // Saved as you go, so stepping away never loses anything.
  const change = (patch: Partial<Journey["plan"]>) => {
    const next = { ...plan, ...patch };
    setPlan(next);
    updateJourney(j.id, { plan: next });
  };
  return (
    <Card className="space-y-7 sm:p-9">
      <TextArea label={t("What do you want to get across?")} value={plan.message} onChange={(e) => change({ message: e.target.value })} maxLength={400} />
      <TextArea label={t("Why does it matter to you?")} optional value={plan.why} onChange={(e) => change({ why: e.target.value })} maxLength={400} />
      <TextArea
        label={t("What do you expect will happen?")}
        hint={t("You’ll see this again afterwards, next to what really happened.")}
        optional
        value={plan.prediction}
        onChange={(e) => change({ prediction: e.target.value })}
        maxLength={400}
      />
      <ChoiceChips
        legend={t("Anything you’d like to lean on?")}
        hint={t("Pick any, or none.")}
        options={SUPPORT_OPTIONS.map((o) => ({ ...o, label: tx(o.label) }))}
        value={plan.supports}
        onChange={(supports) => change({ supports })}
        columns
      />
      <Button size="lg" onClick={() => setStage(j.id, "rehearse")}>
        {t("Continue to rehearsing")}
      </Button>
    </Card>
  );
}

function Rehearse({ j }: { j: Journey }) {
  const setStage = useApp((s) => s.setJourneyStage);
  const n = j.rehearsalIds.length;
  return (
    <Card className="sm:p-9">
      <h2 className="text-2xl">{n === 0 ? t("Try it with someone who waits") : n === 1 ? t("One rehearsal so far") : count(n, "{n} rehearsal so far", "{n} rehearsals so far")}</h2>
      <p className="mt-2 max-w-prose text-ink-soft">
        {t("Rehearse as many times as is useful, or go straight to doing it. Your plan will be beside you in the conversation.")}
      </p>
      <PlanSummary j={j} />
      <div className="mt-7 flex flex-wrap gap-2">
        <ButtonLink href={`/talk/session?journey=${j.id}`} size="lg">
          {n ? t("Rehearse again") : t("Rehearse now")}
        </ButtonLink>
        <Button size="lg" variant="secondary" onClick={() => setStage(j.id, "attempt")}>
          {t("I’m ready to do it")}
        </Button>
      </div>
    </Card>
  );
}

function Attempt({ j }: { j: Journey }) {
  const record = useApp((s) => s.recordAttempt);
  return (
    <Card className="sm:p-9">
      <h2 className="text-2xl">{t("In your own time")}</h2>
      <p className="mt-2 max-w-prose text-ink-soft">{t("Have the conversation when you’re ready, then come back and say how it went.")}</p>
      <PlanSummary j={j} />
      {j.attempt?.outcome === "not_yet" ? (
        <Callout tone="info" role="status" className="mt-6">
          <p>{t("Not yet is fine. This will be here whenever you want it.")}</p>
        </Callout>
      ) : null}
      <div className="mt-7 flex flex-wrap gap-2">
        <Button size="lg" onClick={() => record(j.id, "did")}>
          {t("I did it")}
        </Button>
        <Button size="lg" variant="secondary" onClick={() => record(j.id, "partly")}>
          {t("I did part of it")}
        </Button>
        <Button size="lg" variant="quiet" onClick={() => record(j.id, "not_yet")}>
          {t("Not yet")}
        </Button>
      </div>
      <p className="mt-6 text-[0.9375rem] text-ink-soft">
        {rich("If it would help to show something first, there’s <a>a card you can hold up</a>.", {
          a: (s) => (
            <Link href="/card" className="font-semibold text-sea underline underline-offset-4">
              {s}
            </Link>
          ),
        })}
      </p>
    </Card>
  );
}

function Reflect({ j }: { j: Journey }) {
  const tx = useTx();
  const save = useApp((s) => s.saveReflection);
  const [whatHappened, setHappened] = useState("");
  const [ratings, setRatings] = useState<SelfRatings>({});
  const [helped, setHelped] = useState<string[]>([]);
  return (
    <Card className="space-y-8 sm:p-9">
      <div>
        <h2 className="text-2xl">{j.attempt?.outcome === "partly" ? t("You did part of it") : t("You did it")}</h2>
        <p className="mt-2 text-ink-soft">{t("Everything here is optional.")}</p>
      </div>
      {j.plan.prediction ? <Quote label={t("Beforehand, you expected")}>{j.plan.prediction}</Quote> : null}
      <TextArea label={t("What actually happened?")} optional value={whatHappened} onChange={(e) => setHappened(e.target.value)} maxLength={1000} />
      <Ratings about="moment" value={ratings} onChange={setRatings} />
      <ChoiceChips
        legend={t("Did any of this help?")}
        options={SUPPORT_OPTIONS.map((o) => ({ ...o, label: tx(o.label) }))}
        value={helped}
        onChange={setHelped}
        columns
      />
      <Button size="lg" onClick={() => save(j.id, { ratings, whatHappened: whatHappened.trim() || undefined, helped })}>
        {t("Save and finish")}
      </Button>
    </Card>
  );
}

function Done({ j }: { j: Journey }) {
  const tx = useTx();
  const choose = useApp((s) => s.chooseNextStep);
  const suggestions = suggestNextSteps(j);
  const r = j.reflection;
  const rated = r ? RATING_ORDER.filter((k) => r.ratings[k] !== undefined) : [];
  return (
    <div className="space-y-4">
      {j.plan.prediction || r?.whatHappened ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {j.plan.prediction ? (
            <Card>
              <Quote label={t("What you expected")}>{j.plan.prediction}</Quote>
            </Card>
          ) : null}
          {r?.whatHappened ? (
            <Card>
              <Quote label={t("What happened")}>{r.whatHappened}</Quote>
            </Card>
          ) : null}
        </div>
      ) : null}
      {rated.length || r?.helped.length ? (
        <Card>
          {rated.length ? (
            <dl className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
              {rated.map((k) => (
                <div key={k} className="flex items-baseline justify-between gap-4">
                  <dt className="text-ink-soft">{t(RATING_ITEMS[k].title)}</dt>
                  <dd className="font-semibold">{t("{n} of 5", { n: r?.ratings[k] ?? 0 })}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          {r?.helped.length ? (
            <div className={rated.length ? "mt-5 border-t border-line pt-5" : undefined}>
              <h3 className="text-base">{t("What helped")}</h3>
              <ul className="mt-1.5 space-y-1 text-ink-soft">
                {r.helped.map((id) => (
                  <li key={id}>{tx(labelFor(SUPPORT_OPTIONS, id))}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </Card>
      ) : null}
      <Card className="sm:p-9">
        <ChoiceCards
          legend={t("What next, if anything?")}
          hint={t("These come from what you chose and told us, never from how you sounded.")}
          value={j.nextStep?.kind}
          onChange={(kind) => {
            const s = suggestions.find((x) => x.kind === kind);
            if (s) choose(j.id, { kind, label: s.label, href: s.href });
          }}
          options={suggestions.map((s) => ({ id: s.kind, label: t(s.label), detail: t(s.detail) }))}
        />
        {j.nextStep?.href ? (
          <ButtonLink href={j.nextStep.href} size="lg" className="mt-6">
            {t("Go there")}
          </ButtonLink>
        ) : null}
      </Card>
    </div>
  );
}

function PlanSummary({ j }: { j: Journey }) {
  const tx = useTx();
  if (!j.plan.message && j.plan.supports.length === 0) return null;
  return (
    <div className="mt-6 space-y-4 rounded-field bg-ground p-5">
      {j.plan.message ? <Quote label={t("What you want to get across")}>{j.plan.message}</Quote> : null}
      {j.plan.supports.length ? (
        <div>
          <p className="text-sm text-ink-soft">{t("Leaning on")}</p>
          <ul className="mt-1 space-y-1">
            {j.plan.supports.map((id) => (
              <li key={id}>{tx(labelFor(SUPPORT_OPTIONS, id))}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function Quote({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="text-sm text-ink-soft">{label}</p>
      <p className="mt-1 whitespace-pre-wrap break-words font-display text-lg font-semibold leading-snug">{children}</p>
    </div>
  );
}
