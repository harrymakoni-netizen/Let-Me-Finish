"use client";

import { ArrowRight, Bookmark, BookmarkCheck, Check, Play, Search, Square } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useId, useState } from "react";
import { MODULES, getModule, searchModules, type Module } from "@/lib/content/modules";
import { useApp, useData, useLanding, useStopwatch, useTx } from "@/lib/hooks";
import { count, midSentence, msg, t } from "@/lib/i18n";
import { cx, formatDuration } from "@/lib/util";
import { Mark } from "../brand";
import { Button, ButtonLink, TextButton } from "../ui/button";
import { Segmented, inputClass } from "../ui/form";
import { BackLink, Band, Callout, EmptyState, LinkRow, NotHere, PageHeader, Tag, titleClass } from "../ui/layout";

const KIND: Record<Module["kind"], string> = {
  technique: msg("Technique"),
  acceptance: msg("Acceptance"),
  participation: msg("Taking part"),
  information: msg("Information"),
};

type View = "exercises" | "library" | "saved";
const VIEWS: { id: View; label: string }[] = [
  { id: "exercises", label: msg("Exercises") },
  { id: "library", label: msg("Library") },
  { id: "saved", label: msg("Saved") },
];

export function PracticeScreen() {
  const params = useSearchParams();
  const router = useRouter();
  const tx = useTx();
  const daily = params.get("daily") ? "&daily=1" : "";
  const view = VIEWS.find((v) => v.id === params.get("view"))?.id ?? "exercises";
  const saved = useData((d) => d.savedModuleIds);
  const words = useData((d) => d.profile.personalWords.length);
  const [query, setQuery] = useState("");
  const searchId = useId();

  const list =
    view === "library"
      ? searchModules(query, tx)
      : view === "saved"
        ? MODULES.filter((m) => saved.includes(m.id))
        : MODULES.filter((m) => m.kind !== "information");

  return (
    <div>
      <PageHeader
        title={t("Practice")}
        lead={t("Short things to try on your own. All of it is optional, and different things suit different people.")}
      />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Segmented
          legend={t("Show")}
          hideLegend
          options={VIEWS.map((v) => ({ ...v, label: t(v.label) }))}
          value={view}
          onChange={(v) => router.replace(`/practice?view=${v}${daily}`, { scroll: false })}
        />
        {view === "library" ? (
          <div className="relative w-full sm:w-72">
            <label htmlFor={searchId} className="sr-only">
              {t("Search the library")}
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-ink-faint"
            />
            <input
              id={searchId}
              type="search"
              placeholder={t("Search the library")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className={cx(inputClass, "pl-12")}
            />
          </div>
        ) : null}
      </div>

      {view === "exercises" ? (
        <LinkRow
          className="mb-3"
          href="/practice/words"
          title={t("Words that matter to you")}
          detail={t("Your name, your street, the drink you actually want. Keep them here and say them at your own pace.")}
          meta={words ? t("{n} saved", { n: words }) : undefined}
        />
      ) : null}

      <p className="sr-only" role="status">
        {count(list.length, "{n} lesson", "{n} lessons")}
      </p>
      {list.length ? (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {list.map((m) => (
            <li key={m.id}>
              <Link
                href={`/practice/view?id=${m.id}${daily}`}
                className="flex h-full flex-col rounded-card bg-surface p-5 transition-colors duration-200 hover:bg-sea-wash sm:p-7"
              >
                <span className="flex items-center justify-between text-sm text-ink-soft">
                  <span>{t("{kind}, {n} min", { kind: t(KIND[m.kind]), n: m.minutes })}</span>
                  {saved.includes(m.id) ? (
                    <span className="inline-flex items-center gap-1 text-sea">
                      <BookmarkCheck aria-hidden="true" className="size-4" /> {t("Saved")}
                    </span>
                  ) : null}
                </span>
                <span className="mt-3 block font-display text-[1.375rem] font-semibold leading-snug">{tx(m.title)}</span>
                <span className="mt-2 block flex-1 leading-snug text-ink-soft">{tx(m.summary)}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : view === "saved" ? (
        <EmptyState title={t("Nothing saved yet")}>{t("Open any lesson and choose Save to keep it here.")}</EmptyState>
      ) : (
        <EmptyState title={t("Nothing matches that")}>{t("Try a shorter word, or clear the search to see everything.")}</EmptyState>
      )}

      {MODULES.some((m) => m.review.status !== "reviewed") ? (
        <Callout tone="warn" className="mt-8" title={t("Awaiting clinical review")}>
          <p>
            {tx(
              "These lessons have not yet been checked by a qualified {therapist}. Treat them as ideas, and skip anything that doesn’t feel right.",
            )}
          </p>
        </Callout>
      ) : null}
    </div>
  );
}

export function ModuleView() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const m = getModule(id);
  if (!m)
    return (
      <NotHere title={t("That lesson isn’t here")} action={<ButtonLink href="/practice">{t("See all exercises")}</ButtonLink>}>
        {t("It may have been renamed or removed.")}
      </NotHere>
    );
  return <Lesson key={m.id} m={m} fromDaily={Boolean(params.get("daily"))} />;
}

const VERDICTS = [
  { id: "useful", label: msg("Useful") },
  { id: "unsure", label: msg("Not sure") },
  { id: "not_for_me", label: msg("Not for me") },
] as const;

function Lesson({ m, fromDaily }: { m: Module; fromDaily: boolean }) {
  const tx = useTx();
  const logPractice = useApp((s) => s.logPractice);
  const setPracticeVerdict = useApp((s) => s.setPracticeVerdict);
  const setDailyStep = useApp((s) => s.setDailyStep);
  const toggleSaved = useApp((s) => s.toggleSavedModule);
  const saved = useData((d) => d.savedModuleIds.includes(m.id));
  const last = useData((d) => [...d.practice].reverse().find((p) => p.moduleId === m.id)?.verdict);
  const verdict = VERDICTS.find((v) => v.id === last);
  const watch = useStopwatch();
  // -1 is the introduction; steps.length is the end.
  const [at, setAt] = useState(-1);
  const [logged, setLogged] = useState<{ id: string; verdict?: string } | null>(null);
  const guided = m.steps.length > 0;
  const landing = useLanding(at === -1 ? "intro" : at < m.steps.length ? "steps" : "after");

  const finish = () => {
    const now = new Date();
    const started = new Date(now.getTime() - watch.elapsed * 1000);
    setLogged({
      id: logPractice({
        moduleId: m.id,
        startedAt: started.toISOString(),
        completedAt: now.toISOString(),
        durationSec: watch.elapsed,
      }),
    });
    watch.stop();
    setDailyStep("exercise", "done");
    setAt(m.steps.length);
  };

  const back = fromDaily
    ? { href: "/home", label: t("Today") }
    : { href: guided ? "/practice" : "/practice?view=library", label: t("Practice") };

  return (
    <div>
      <Band className="pt-3 sm:pt-6">
        <div className="mb-4 flex items-center justify-between sm:mb-6">
          <BackLink href={back.href}>{back.label}</BackLink>
          <Button
            variant="quiet"
            size="sm"
            icon={
              saved ? <BookmarkCheck aria-hidden="true" className="size-4" /> : <Bookmark aria-hidden="true" className="size-4" />
            }
            onClick={() => toggleSaved(m.id)}
            aria-pressed={saved}
          >
            {saved ? t("Saved") : t("Save")}
          </Button>
        </div>

        {at === -1 ? (
          <div>
            <p className="text-ink-soft">
              {t("{kind}, about {n} min", { kind: t(KIND[m.kind]), n: m.minutes })}
            </p>
            <h1 ref={landing} tabIndex={-1} className={cx(titleClass, "mt-2")}>
              {tx(m.title)}
            </h1>
            <p className="mt-5 max-w-[38rem] text-lg leading-relaxed text-ink-soft sm:text-xl sm:leading-relaxed">
              {tx(m.summary)}
            </p>
            {guided ? (
              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
                <Button size="lg" variant="voice" onClick={() => setAt(0)}>
                  {t("Begin")}
                </Button>
                <span className="text-ink-soft">{t("{n} steps. You choose when to move on.", { n: m.steps.length })}</span>
              </div>
            ) : null}
          </div>
        ) : null}

        {at >= 0 && at < m.steps.length ? (
          <div className="flex min-h-[24rem] flex-col sm:min-h-[28rem]">
            <h1 ref={landing} tabIndex={-1} className="sr-only">
              {tx(m.title)}
            </h1>
            <div aria-hidden="true" className="flex items-end gap-3">
              {m.steps.map((s, i) =>
                i === at ? (
                  <Mark key={s} className="w-12" />
                ) : (
                  <span key={s} className={cx("mb-1 size-2.5 rounded-full", i < at ? "bg-ink" : "border-2 border-line-strong")} />
                ),
              )}
            </div>
            <div key={at} className="rise flex flex-1 flex-col justify-center py-8" aria-live="polite">
              <p className="text-ink-soft">
                {t("Step {n} of {total}", { n: at + 1, total: m.steps.length })}
              </p>
              <p className="mt-3 max-w-[26ch] font-display text-[2rem] font-semibold leading-tight sm:text-5xl sm:leading-[1.15]">
                {tx(m.steps[at])}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="lg"
                variant="voice"
                onClick={() => (at === m.steps.length - 1 ? finish() : setAt(at + 1))}
                iconAfter={at === m.steps.length - 1 ? undefined : <ArrowRight aria-hidden="true" className="size-5" />}
              >
                {at === m.steps.length - 1 ? t("I’m finished") : t("Next")}
              </Button>
              <Button size="lg" variant="quiet" onClick={() => setAt(at - 1)}>
                {t("Back")}
              </Button>
            </div>
          </div>
        ) : null}

        {at === m.steps.length && guided ? (
          <div className="rise">
            <h1 ref={landing} tabIndex={-1} className={titleClass}>
              {t("How was that?")}
            </h1>
            <p className="mt-5 max-w-[38rem] text-lg text-ink-soft sm:text-xl">
              {t("Any answer is a good one. It helps you remember what suits you, and nothing else.")}
            </p>
            <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label={t("How was that?")}>
              {VERDICTS.map((v) => (
                <Button
                  key={v.id}
                  size="lg"
                  variant={logged?.verdict === v.id ? "voice" : "secondary"}
                  aria-pressed={logged?.verdict === v.id}
                  icon={logged?.verdict === v.id ? <Check aria-hidden="true" className="size-4" /> : undefined}
                  onClick={() => {
                    if (!logged) return;
                    setPracticeVerdict(logged.id, v.id);
                    setLogged({ ...logged, verdict: v.id });
                  }}
                >
                  {t(v.label)}
                </Button>
              ))}
            </div>
          </div>
        ) : null}
      </Band>

      <div className="max-w-3xl">
        {at === -1 ? (
          <div>
            <div className="prose-lmf text-lg leading-relaxed">
              {m.notes.map((n) => (
                <p key={n}>{tx(n)}</p>
              ))}
            </div>
            {guided ? (
              <Callout tone="warn" className="mt-8" title={t("Not for everyone")}>
                <p>{tx(m.contraindications)}</p>
              </Callout>
            ) : (
              <p className="mt-6 text-[0.9375rem] text-ink-faint">{tx(m.contraindications)}</p>
            )}
            <p className="mt-6 flex flex-wrap items-center gap-2 text-sm text-ink-faint">
              {m.review.status === "reviewed" ? (
                <Tag tone="sea">{t("Reviewed {date}", { date: m.review.reviewedOn ?? "" })}</Tag>
              ) : (
                <Tag tone="warn">{t("Awaiting clinical review")}</Tag>
              )}
              {t("Version {n}", { n: m.version })}
              {verdict ? `. ${t("Last time you said: {verdict}.", { verdict: midSentence(t(verdict.label)) })}` : ""}
            </p>
          </div>
        ) : null}

        {at >= 0 && at < m.steps.length ? (
          <div className="-mt-4 flex flex-wrap items-center gap-x-4 text-[0.9375rem] text-ink-soft">
            {watch.running ? (
              <TextButton onClick={watch.stop}>
                <Square aria-hidden="true" className="size-4" /> {t("Stop the timer")}
              </TextButton>
            ) : (
              <TextButton onClick={watch.start}>
                <Play aria-hidden="true" className="size-4" /> {watch.elapsed ? t("Carry on timing") : t("Time this, if it helps")}
              </TextButton>
            )}
            {watch.elapsed > 0 ? <span>{formatDuration(watch.elapsed)}</span> : null}
          </div>
        ) : null}

        {at === m.steps.length && guided ? (
          <div className="flex flex-wrap gap-2">
            <ButtonLink href={back.href}>{fromDaily ? t("Back to today") : t("Done")}</ButtonLink>
            <Button
              variant="quiet"
              onClick={() => {
                watch.reset();
                setLogged(null);
                setAt(0);
              }}
            >
              {t("Go through it again")}
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
