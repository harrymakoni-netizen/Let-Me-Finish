import Link from "next/link";
import { LifeBuoy, Plus } from "lucide-react";
import { getScenario } from "@/lib/content/scenarios";
import { t } from "@/lib/i18n";
import { makeTx } from "@/lib/terms";
import { SkipLink } from "./app-shell";
import { Arc, Mark, Wordmark } from "./brand";
import { SceneArt } from "./scene-art";
import { ButtonLink } from "./ui/button";
import { PatienceDemo, SkipToHome } from "./welcome-demo";

const tx = makeTx("stammer");
const wide = "mx-auto w-full max-w-[78rem] gutter";

const PROMISES = [
  [
    "It waits",
    "A pause, a repetition or a long block is never taken as the end of your turn. You end it, with one clear button.",
  ],
  [
    "It stays with you",
    "Audio is never saved. What you add stays on your device, and you can take a copy or delete all of it whenever you like.",
  ],
  [
    "It never marks you",
    "Nothing measures how you sound. There are no scores or streaks, and nobody tells you to slow down or relax.",
  ],
];

const SCENES = ["coffee-order", "phone-appointment", "job-interview", "seminar-question", "incoming-call", "disclosure-manager"];

const JOURNEY = [
  ["Prepare", "Decide what you want to get across, and what you might lean on."],
  ["Rehearse", "Practise it with a partner who waits, as many times as you like."],
  ["Do it", "Have the real conversation in your own time. “Not yet” is a fine answer."],
  ["Look back", "Did you say what you wanted to? How it sounded isn’t the question."],
];

const QUESTIONS = [
  [
    "Will this cure my stammer?",
    "No, and we won’t pretend otherwise. It’s a place to practise taking part in the conversations that matter to you.",
  ],
  [
    "Do I have to speak out loud?",
    "No. Every part of the app works by typing, and you can switch between speaking and typing in the middle of a turn.",
  ],
  [
    "Is my voice recorded?",
    "No. Your words are turned into text while you practise and the audio is never saved. In most browsers that happens through the browser’s own speech service, which we explain before you switch it on.",
  ],
  ["Do I need an account?", "No. You start as a guest, and everything stays on your device."],
  [
    "Does it replace speech therapy?",
    "No. A qualified speech and language therapist can assess and support you in ways an app can’t. The Support page lists organisations that can help.",
  ],
];

export function Welcome() {
  return (
    <div className="min-h-dvh bg-ground">
      <SkipToHome />
      <SkipLink />
      <div className="stage overflow-hidden">
        <header className={`${wide} @container flex min-h-18 items-center justify-between`}>
          <Wordmark href="/" />
          <Link
            href="/support"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 font-medium text-ink-soft hover:text-ink"
          >
            <LifeBuoy aria-hidden="true" className="size-[1.125rem]" />
            {t("Support")}
          </Link>
        </header>
        <main
          id="main"
          tabIndex={-1}
          className={`${wide} grid grid-cols-1 items-end gap-x-16 gap-y-14 pt-10 outline-none sm:pt-16 lg:grid-cols-[1.15fr_1fr] lg:pt-6`}
        >
          <div className="lg:self-center lg:pb-20">
            <h1 className="-ml-[0.04em] text-[clamp(3.5rem,15vw,8.5rem)] leading-[0.92] lg:text-[clamp(5.5rem,9.2vw,8.75rem)]">
              {t("Let me finish")}
            </h1>
            <p className="mt-8 max-w-lg text-xl leading-relaxed text-ink-soft sm:text-2xl sm:leading-relaxed">
              Rehearse the conversations that matter with a partner who waits, through every pause and every block, until{" "}
              <span className="text-ink">{t("you")}</span> say you’re done. For adults who stammer.
            </p>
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
        className={`${wide} grid grid-cols-1 gap-x-20 gap-y-12 py-20 sm:py-32 lg:grid-cols-[1fr_1.1fr]`}
        aria-labelledby="promise"
      >
        <div>
          <h2 id="promise" className="max-w-[12ch] text-[min(2.75rem,12vw)] sm:text-6xl">
            {t("Only you decide when you’re done")}
          </h2>
          <p className="mt-7 max-w-md text-lg leading-relaxed text-ink-soft">
            <Mark className="mb-1 mr-1 inline w-12 text-sea" /> {t("Our mark is a fermata. In written music it means “hold this for as long as you like”, and the whole orchestra waits.")}
          </p>
        </div>
        <dl className="border-b border-line">
          {PROMISES.map(([title, text]) => (
            <div key={title} className="border-t border-line py-7">
              <dt className="font-display text-2xl font-semibold sm:text-3xl">{title}</dt>
              <dd className="mt-2 max-w-xl text-lg leading-relaxed text-ink-soft">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="bg-surface" aria-labelledby="scenes">
        <div className={`${wide} py-20 sm:py-32`}>
          <h2 id="scenes" className="max-w-[16ch] text-[min(2.75rem,12vw)] sm:text-6xl">
            {t("Eleven scenes, or write your own")}
          </h2>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink-soft">
            A counter, a classroom, a phone that rings. Whatever is{" "}
            <span className="whitespace-nowrap">
              {t("pink")} <span aria-hidden="true" className="inline-block size-3 rounded-full bg-voice-art" />
            </span>{" "}
            is you.
          </p>
          <ul className="mt-14 grid grid-cols-1 gap-x-10 gap-y-14 sm:mt-20 sm:grid-cols-2 lg:grid-cols-3">
            {SCENES.map((id) => {
              const s = getScenario(id);
              if (!s) return null;
              return (
                <li key={id}>
                  <SceneArt scenario={s} className="aspect-[5/3]" />
                  <h3 className="mt-5 text-2xl">{tx(s.title)}</h3>
                  <p className="mt-1.5 max-w-sm text-ink-soft">{tx(s.summary)}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className={`${wide} py-20 sm:py-32`} aria-labelledby="journey">
        <h2 id="journey" className="max-w-[14ch] text-[min(2.75rem,12vw)] sm:text-6xl">
          {t("Then go and have the real one")}
        </h2>
        <ol className="mt-14 grid grid-cols-1 gap-10 sm:mt-20 lg:grid-cols-4 lg:gap-0">
          {JOURNEY.map(([title, text], i) => (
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
                className={`relative mb-4 block size-6 rounded-full ${i === 2 ? "bg-voice-art" : "bg-sea"}`}
              />
              <h3 className="text-2xl sm:text-3xl">{title}</h3>
              <p className="mt-2 max-w-sm text-lg leading-relaxed text-ink-soft">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-surface" aria-labelledby="questions">
        <div className={`${wide} grid grid-cols-1 gap-10 py-20 sm:py-32 lg:grid-cols-[1fr_1.5fr] lg:gap-20`}>
          <h2 id="questions" className="text-[min(2.75rem,12vw)] sm:text-6xl">
            {t("Straight answers")}
          </h2>
          <div className="border-t border-line-strong">
            {QUESTIONS.map(([q, a]) => (
              <details key={q} className="group border-b border-line-strong">
                <summary className="flex min-h-18 cursor-pointer list-none items-center justify-between gap-4 py-4 font-display text-xl font-semibold leading-snug sm:text-2xl [&::-webkit-details-marker]:hidden">
                  {q}
                  <Plus aria-hidden="true" className="size-6 shrink-0 text-sea transition-transform group-open:rotate-45" />
                </summary>
                <p className="max-w-xl pb-6 text-lg leading-relaxed text-ink-soft">{a}</p>
              </details>
            ))}
            <p className="mt-8 max-w-xl leading-relaxed text-ink-soft">
              {t("Let Me Finish is an early concept. It hasn’t been clinically validated, and its lessons are still waiting for review by a qualified therapist. Every technique in it is optional, and what suits one person may not suit another.")}
            </p>
          </div>
        </div>
      </section>

      <section className="stage relative overflow-hidden" aria-labelledby="begin">
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 mx-auto w-[130vw] max-w-[84rem] max-sm:-ml-[15vw]">
          <Arc className="w-full text-surface" />
        </div>
        <div className={`${wide} relative flex flex-col items-center pb-24 pt-40 text-center sm:pb-32 sm:pt-72`}>
          <h2 id="begin" className="max-w-[12ch] text-[min(3.25rem,14vw)] sm:text-7xl">
            {t("Take your time. We’ll wait.")}
          </h2>
          <ButtonLink href="/start" variant="voice" size="lg" className="mt-10">
            {t("Start as a guest")}
          </ButtonLink>
        </div>
      </section>

      <footer className="stage border-t border-line">
        <div className={`${wide} flex flex-wrap items-center justify-between gap-3 py-6 text-ink-soft`}>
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
