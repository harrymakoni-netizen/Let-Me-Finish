"use client";

import Link from "next/link";
import { LifeBuoy, Plus, Square, Volume2 } from "lucide-react";
import { ALL_SCENARIOS, getScenario } from "@/lib/content/scenarios";
import { useTx } from "@/lib/hooks";
import { LANGUAGES, currentLanguage, msg, t, type Lang } from "@/lib/i18n";
import type { VoiceRole } from "@/lib/speech/clips";
import { SAMPLES } from "@/lib/speech/samples";
import type { AgeGroup } from "@/lib/types";
import { cx } from "@/lib/util";
import { SkipLink } from "./app-shell";
import { Arc, Mark, Wordmark } from "./brand";
import { LanguageSelect, rich } from "./language";
import { SceneArt } from "./scene-art";
import { ButtonLink } from "./ui/button";
import { useSample } from "./voice-sample";
import { PatienceDemo, SkipToHome } from "./welcome-demo";

const wide = "mx-auto w-full max-w-[78rem] gutter";
const heading = "text-[min(2.75rem,12vw)] sm:text-6xl";

const PROMISES = [
  {
    title: msg("It waits"),
    text: msg("A pause, a repetition or a long block is never taken as the end of your turn. You end it, with one clear button."),
  },
  {
    title: msg("It stays with you"),
    text: msg(
      "Audio is never saved. What you add stays on your device, and you can take a copy or delete all of it whenever you like.",
    ),
  },
  {
    title: msg("It never marks you"),
    text: msg("Nothing measures how you sound. There are no scores or streaks, and nobody tells you to slow down or relax."),
  },
];

const FOR: { id: AgeGroup; title: string; text: string; scenes: string[] }[] = [
  {
    id: "child",
    title: msg("Children, with a grown-up"),
    text: msg(
      "Up to 12. Pretend conversations, talking games and short stories, read aloud by a character called Dot. Nothing listens, nothing is typed, and there’s no AI.",
    ),
    scenes: ["playground-hello", "phone-grandpa", "game-alien"],
  },
  {
    id: "teen",
    title: msg("Teenagers"),
    text: msg(
      "13 to 17. A question in class, a group project, the interview for a Saturday job. No AI here either: every reply was written in advance.",
    ),
    scenes: ["class-question", "group-project", "saturday-job"],
  },
  {
    id: "adult",
    title: msg("Adults"),
    text: msg(
      "Interviews, meetings, phone calls, coffee. Or write a scene of your own, and turn on an AI partner who answers what you actually say.",
    ),
    scenes: ["job-interview", "phone-appointment", "coffee-order"],
  },
];

/** One voice for each language, women and men by turns. */
const VOICES: Record<Lang, VoiceRole> = { en: "woman", es: "man", fr: "woman", pt: "man", it: "woman", de: "man" };

const JOURNEY = [
  { title: msg("Prepare"), text: msg("Decide what you want to get across, and what you might lean on.") },
  { title: msg("Rehearse"), text: msg("Practise it with a partner who waits, as many times as you like.") },
  { title: msg("Do it"), text: msg("Have the real conversation in your own time. “Not yet” is a fine answer.") },
  { title: msg("Look back"), text: msg("Did you say what you wanted to? How it sounded isn’t the question.") },
];

const QUESTIONS = [
  {
    q: msg("Will this cure my {stammer}?"),
    a: msg("No, and we won’t pretend otherwise. It’s a place to practise taking part in the conversations that matter to you."),
  },
  {
    q: msg("Is it right for my child?"),
    a: msg(
      "The part for children is for up to 12, and a grown-up sets it up. There is no microphone, no typing and no AI, and every line was written in advance. It isn’t therapy, and it works best with you beside them. If you’re worried about how your child talks, a {therapist} is the person to ask.",
    ),
  },
  {
    q: msg("Do I have to speak out loud?"),
    a: msg(
      "No. You can type every conversation, or speak with nothing listening, or use the microphone. You can change your mind in the middle of a turn.",
    ),
  },
  {
    q: msg("Is my voice recorded?"),
    a: msg(
      "No. The microphone stays off unless you turn it on. If you do, your words are turned into text while you practise and the audio is never saved. In most browsers that happens through the browser’s own speech service, which we explain before you switch it on.",
    ),
  },
  {
    q: msg("Are the voices real people?"),
    a: msg(
      "No. They’re made by a computer and come with the app. If you’d rather hear your own device’s voice, you can change it in Settings.",
    ),
  },
  {
    q: msg("Do I need an account?"),
    a: msg("No. You start as a guest, and everything stays on your device."),
  },
  {
    q: msg("Does it replace speech therapy?"),
    a: msg(
      "No. A qualified {therapist} can assess and support you in ways an app can’t. The Support page lists organisations that can help.",
    ),
  },
];

export function Welcome() {
  const tx = useTx();
  return (
    <div className="min-h-dvh bg-ground">
      <SkipToHome />
      <SkipLink />
      <div className="stage overflow-hidden">
        <header className={cx(wide, "@container flex min-h-18 items-center justify-between")}>
          <Wordmark href="/" tight />
          <span className="flex items-center gap-1 sm:gap-4">
            <LanguageSelect compact />
            <Link
              href="/support"
              aria-label={t("Support")}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg px-2 font-medium text-ink-soft hover:text-ink"
            >
              <LifeBuoy aria-hidden="true" className="size-[1.125rem]" />
              <span className="max-sm:hidden">{t("Support")}</span>
            </Link>
          </span>
        </header>
        <main
          id="main"
          tabIndex={-1}
          className={cx(
            wide,
            "grid grid-cols-1 items-end gap-x-16 gap-y-14 pt-10 outline-none sm:pt-16 lg:grid-cols-[1.15fr_1fr] lg:pt-6",
          )}
        >
          <div className="lg:self-center lg:pb-20">
            <h1 className="-ml-[0.04em] break-words text-[clamp(min(3.5rem,17vw),15vw,8.5rem)] leading-[0.92] lg:text-[clamp(5.5rem,9.2vw,8.75rem)]">
              {t("Let me finish")}
            </h1>
            <p className="mt-8 max-w-lg text-xl leading-relaxed text-ink-soft sm:text-2xl sm:leading-relaxed">
              {rich(
                "Rehearse the conversations that matter with a partner who waits, through every pause and every block, until <you>you</you> say you’re done.",
                { you: (s) => <span className="text-ink">{s}</span> },
              )}
            </p>
            <p className="mt-4 text-lg font-semibold sm:text-xl">{tx("For children, teenagers and adults who {stammer}.")}</p>
            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3">
              <ButtonLink href="/start" variant="voice" size="lg">
                {t("Start as a guest")}
              </ButtonLink>
              <Link
                href="/privacy"
                className="inline-flex min-h-11 items-center font-semibold underline decoration-line-strong underline-offset-8 hover:decoration-ink"
              >
                {t("How your data is handled")}
              </Link>
            </div>
            <p className="mt-5 text-ink-soft">{t("No account and no voice sample. Set up in a few minutes.")}</p>
          </div>
          <PatienceDemo />
        </main>
      </div>

      <section
        className={cx(wide, "grid grid-cols-1 gap-x-20 gap-y-12 py-20 sm:py-32 lg:grid-cols-[1fr_1.1fr]")}
        aria-labelledby="promise"
      >
        <div>
          <h2 id="promise" className={cx("max-w-[12ch]", heading)}>
            {t("Only you decide when you’re done")}
          </h2>
          <p className="mt-7 max-w-md text-lg leading-relaxed text-ink-soft">
            <Mark className="mb-1 mr-1 inline w-12 text-sea" />{" "}
            {t(
              "Our mark is a fermata. In written music it means “hold this for as long as you like”, and the whole orchestra waits.",
            )}
          </p>
        </div>
        <dl className="border-b border-line">
          {PROMISES.map(({ title, text }) => (
            <div key={title} className="border-t border-line py-7">
              <dt className="font-display text-2xl font-semibold sm:text-3xl">{t(title)}</dt>
              <dd className="mt-2 max-w-xl text-lg leading-relaxed text-ink-soft">{t(text)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="bg-surface" aria-labelledby="ages">
        <div className={cx(wide, "pb-10 pt-20 sm:pb-20 sm:pt-32")}>
          <h2 id="ages" className={cx("max-w-[14ch]", heading)}>
            {t("At seven or at seventy")}
          </h2>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink-soft">
            {t(
              "Say who it’s for, and the scenes, the words and the help on hand all change to fit. There are {n} scenes so far.",
              {
                n: ALL_SCENARIOS.length,
              },
            )}{" "}
            {rich("Whatever is <pink>pink</pink> is you.", {
              pink: (s) => (
                <span className="whitespace-nowrap">
                  {s} <span aria-hidden="true" className="inline-block size-3 rounded-full bg-voice-art" />
                </span>
              ),
            })}
          </p>
          <div className="mt-12 sm:mt-20">
            {FOR.map((who) => (
              <section
                key={who.id}
                aria-labelledby={`for-${who.id}`}
                className="grid grid-cols-1 gap-x-16 gap-y-8 border-t border-line-strong py-10 sm:py-14 lg:grid-cols-[1fr_1.9fr]"
              >
                <div>
                  <h3 id={`for-${who.id}`} className="text-3xl sm:text-4xl">
                    {t(who.title)}
                  </h3>
                  <p className="mt-3 max-w-lg text-lg leading-relaxed text-ink-soft">{t(who.text)}</p>
                </div>
                <div className="@container">
                  <ul className="grid grid-cols-3 gap-x-3 @max-xs:grid-cols-1 @max-xs:gap-y-4 sm:gap-x-8">
                    {who.scenes.map((id) => {
                      const scene = getScenario(id);
                      if (!scene) return null;
                      return (
                        <li key={id} className="@max-xs:flex @max-xs:items-center @max-xs:gap-4">
                          <SceneArt scenario={scene} className="aspect-[5/3] @max-xs:w-24 @max-xs:shrink-0" />
                          <p
                            className={cx(
                              "mt-3 min-w-0 break-words font-display font-semibold leading-tight @max-xs:mt-0 sm:mt-4 sm:text-xl sm:leading-tight",
                              // Long words need somewhere to break under a small picture. English has few enough.
                              "[hyphenate-limit-chars:9_4_4]",
                              currentLanguage() === "en" ? "max-sm:hyphens-auto" : "hyphens-auto",
                            )}
                          >
                            {tx(scene.title)}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </section>
            ))}
          </div>
        </div>
      </section>

      <Voices />

      <section className={cx(wide, "py-20 sm:py-32")} aria-labelledby="journey">
        <h2 id="journey" className={cx("max-w-[14ch]", heading)}>
          {t("Then go and have the real one")}
        </h2>
        <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink-soft">
          {t("Teenagers and adults can plan a real conversation here, from the first idea to looking back on it.")}
        </p>
        <ol className="mt-14 grid grid-cols-1 gap-10 sm:mt-20 lg:grid-cols-4 lg:gap-0">
          {JOURNEY.map(({ title, text }, i) => (
            <li key={title} className="relative lg:pr-10 lg:pt-24">
              {/* One hop from each stage to the next. */}
              {i < JOURNEY.length - 1 ? (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 100 40"
                  preserveAspectRatio="none"
                  className="absolute left-3 top-0 h-22 w-full overflow-visible text-sea forced-color-adjust-auto max-lg:hidden"
                >
                  <path
                    d="M1 39C14 -11 86 -11 99 39"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              ) : null}
              <span
                aria-hidden="true"
                className={cx("relative mb-4 block size-6 rounded-full", i === 2 ? "bg-voice-art" : "bg-sea")}
              />
              <h3 className="text-2xl sm:text-3xl">{t(title)}</h3>
              <p className="mt-2 max-w-sm text-lg leading-relaxed text-ink-soft">{t(text)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-surface" aria-labelledby="questions">
        <div className={cx(wide, "grid grid-cols-1 gap-10 py-20 sm:py-32 lg:grid-cols-[1fr_1.5fr] lg:gap-20")}>
          <h2 id="questions" className={heading}>
            {t("Straight answers")}
          </h2>
          <div className="border-t border-line-strong">
            {QUESTIONS.map(({ q, a }) => (
              <details key={q} className="group border-b border-line-strong">
                <summary className="flex min-h-18 cursor-pointer list-none items-center justify-between gap-4 py-4 font-display text-xl font-semibold leading-snug sm:text-2xl [&::-webkit-details-marker]:hidden">
                  {tx(q)}
                  <Plus aria-hidden="true" className="size-6 shrink-0 text-sea transition-transform group-open:rotate-45" />
                </summary>
                <p className="max-w-xl pb-6 text-lg leading-relaxed text-ink-soft">{tx(a)}</p>
              </details>
            ))}
            <p className="mt-8 max-w-xl leading-relaxed text-ink-soft">
              {tx(
                "Let Me Finish is an early concept. It hasn’t been clinically validated. Its lessons and children’s stories are still waiting for review by a qualified {therapist}, and its translations for review by professional translators. Every technique in it is optional, and what suits one person may not suit another.",
              )}
            </p>
          </div>
        </div>
      </section>

      <section className="stage relative overflow-hidden" aria-labelledby="begin">
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 mx-auto w-[130vw] max-w-[84rem] max-sm:-ml-[15vw]">
          <Arc className="w-full text-surface" />
        </div>
        <div className={cx(wide, "relative flex flex-col items-center pb-24 pt-40 text-center sm:pb-32 sm:pt-72")}>
          <h2 id="begin" className="max-w-[12ch] text-[min(3.25rem,14vw)] sm:text-7xl">
            {t("Take your time. We’ll wait.")}
          </h2>
          <ButtonLink href="/start" variant="voice" size="lg" className="mt-10">
            {t("Start as a guest")}
          </ButtonLink>
        </div>
      </section>

      <footer className="stage border-t border-line">
        <div className={cx(wide, "flex flex-wrap items-center justify-between gap-3 py-6 text-ink-soft")}>
          <span>{t("Your voice. Your words. Your pace.")}</span>
          <nav aria-label={t("Footer")} className="flex gap-6">
            <Link className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-ink" href="/privacy">
              {t("Privacy")}
            </Link>
            <Link className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-ink" href="/support">
              {t("Support")}
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

/** Each language says the same thing in its own voice, when asked to. */
function Voices() {
  const { playing, play, stop } = useSample();
  return (
    <section className="stage" aria-labelledby="voices">
      <div className={cx(wide, "grid grid-cols-1 gap-x-20 gap-y-12 py-20 sm:py-32 lg:grid-cols-[1fr_1.4fr]")}>
        <div>
          <h2 id="voices" className={cx("max-w-[14ch]", heading)}>
            {t("Natural voices, in six languages")}
          </h2>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-ink-soft">
            {t(
              "Whoever you’re talking to in a scene has a lifelike voice, made by a computer and built into the app. Choose your language, and the words, the voices and the scenes all change with it.",
            )}
          </p>
        </div>
        <ul className="border-b border-line">
          {LANGUAGES.map((l) => {
            const on = playing?.lang === l.id;
            const Icon = on ? Square : Volume2;
            return (
              <li key={l.id} className="group relative flex items-center gap-5 border-t border-line py-5 sm:gap-8 sm:py-6">
                <div lang={l.locale} className="min-w-0 flex-1">
                  <p className="font-display text-2xl font-semibold sm:text-4xl">{l.name}</p>
                  <p
                    className={cx("mt-1.5 text-lg leading-snug transition-colors sm:text-xl", on ? "text-ink" : "text-ink-soft")}
                  >
                    {SAMPLES[l.id]}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => (on ? stop() : play(VOICES[l.id], l.id))}
                  // The whole row can be pressed.
                  className={cx(
                    "flex size-14 shrink-0 items-center justify-center rounded-full border-2 transition-colors after:absolute after:inset-0 sm:size-16",
                    on ? "border-ink bg-ink text-ground" : "border-line-strong group-hover:border-ink group-hover:bg-surface",
                  )}
                >
                  <Icon aria-hidden="true" className={cx("size-6", on && "scale-75 fill-current")} />
                  <span className="sr-only">
                    {on ? t("Stop") : t("Listen")}: <span lang={l.locale}>{l.name}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
