import Link from "next/link";
import { LifeBuoy, Plus } from "lucide-react";
import { getScenario } from "@/lib/content/scenarios";
import { makeTx } from "@/lib/terms";
import { SkipLink } from "./app-shell";
import { Stopped, Wordmark } from "./brand";
import { SeatingPlan } from "./seating-plan";
import { ButtonLink } from "./ui/button";
import { PatienceDemo, SkipToHome } from "./welcome-demo";

const tx = makeTx("stammer");
const wide = "mx-auto max-w-[76rem] px-5 sm:px-10";

const PROMISES = [
  ["It waits", "A pause, a repetition or a long block is never taken as the end of your turn. You end it, with one clear button."],
  ["It stays with you", "Audio is never saved. What you add stays on your device, and you can take a copy or delete all of it whenever you like."],
  ["It never marks you", "Nothing measures how you sound. There are no scores or streaks, and nobody tells you to slow down or relax."],
];

const SCENES = ["coffee-order", "phone-appointment", "job-interview", "seminar-question", "incoming-call", "disclosure-manager"];

const JOURNEY = [
  ["Prepare", "Decide what you want to get across, and what you might lean on."],
  ["Rehearse", "Practise it with a partner who waits, as many times as you like."],
  ["Do it", "Have the real conversation in your own time. “Not yet” is a fine answer."],
  ["Look back", "Did you say what you wanted to? How it sounded isn’t the question."],
];

const QUESTIONS = [
  ["Will this cure my stammer?", "No, and we won’t pretend otherwise. It’s a place to practise taking part in the conversations that matter to you."],
  ["Do I have to speak out loud?", "No. Every part of the app works by typing, and you can switch between speaking and typing in the middle of a turn."],
  ["Is my voice recorded?", "No. Your words are turned into text while you practise and the audio is never saved. In most browsers that happens through the browser’s own speech service, which we explain before you switch it on."],
  ["Do I need an account?", "No. You start as a guest, and everything stays on your device."],
  ["Does it replace speech therapy?", "No. A qualified speech and language therapist can assess and support you in ways an app can’t. The Support page lists organisations that can help."],
];

export function Welcome() {
  return (
    <div className="min-h-dvh bg-ground">
      <SkipToHome />
      <SkipLink />
      <div className="bg-night text-on-night">
        <header className={`${wide} flex items-center justify-between py-3`}>
          <Wordmark href="/" />
          <Link
            href="/support"
            className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-[0.9375rem] font-semibold text-on-night-soft hover:bg-night-raised hover:text-on-night"
          >
            <LifeBuoy aria-hidden="true" className="size-4" />
            Support
          </Link>
        </header>
        <main id="main" tabIndex={-1} className={`${wide} pb-16 pt-10 outline-none sm:pb-24 sm:pt-16`}>
          <h1 className="text-[clamp(3.25rem,12.2vw,10.5rem)] leading-[0.92]">
            <Stopped>Let me finish</Stopped>
          </h1>
          <div className="mt-12 grid grid-cols-1 items-start gap-12 lg:mt-16 lg:grid-cols-[1fr_1.05fr] lg:gap-20">
            <div>
              <p className="max-w-lg text-xl leading-relaxed text-on-night-soft sm:text-2xl sm:leading-relaxed">
                Rehearse the conversations that matter with a partner who waits, through every pause and every block, until{" "}
                <span className="text-on-night">you</span> say you’re done.
              </p>
              <p className="mt-6 text-lg">For adults who stammer.</p>
              <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3">
                <ButtonLink href="/start" variant="night" size="lg">
                  Start as a guest
                </ButtonLink>
                <Link href="/privacy" className="inline-flex min-h-11 items-center font-semibold underline decoration-night-line underline-offset-8 hover:decoration-on-night">
                  How your data is handled
                </Link>
              </div>
              <p className="mt-5 text-on-night-soft">No account and no voice sample. Set up in a few minutes.</p>
            </div>
            <PatienceDemo />
          </div>
        </main>
      </div>

      <section className={`${wide} py-20 sm:py-32`} aria-labelledby="promise">
        <h2 id="promise" className="max-w-[18ch] text-4xl sm:text-6xl">
          Only you decide when you’re done.
        </h2>
        <div className="mt-12 grid grid-cols-1 gap-x-12 gap-y-10 sm:mt-16 md:grid-cols-3">
          {PROMISES.map(([title, text]) => (
            <div key={title} className="border-t-2 border-ink pt-5">
              <h3 className="text-2xl">{title}</h3>
              <p className="mt-3 text-lg leading-relaxed text-ink-soft">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-surface" aria-labelledby="scenes">
        <div className={`${wide} py-20 sm:py-32`}>
          <div className="grid grid-cols-1 items-end gap-6 md:grid-cols-[1.4fr_1fr]">
            <h2 id="scenes" className="max-w-[16ch] text-4xl sm:text-6xl">
              Take your place in the room.
            </h2>
            <p className="max-w-md text-lg leading-relaxed text-ink-soft">
              Eleven everyday scenes, or write your own for the conversation you have coming up. In each plan, the{" "}
              <span className="whitespace-nowrap">
                solid dot <span aria-hidden="true" className="inline-block size-3 rounded-full bg-iris" />
              </span>{" "}
              is you.
            </p>
          </div>
          <ul className="mt-12 grid grid-cols-1 gap-x-6 gap-y-10 sm:mt-16 sm:grid-cols-2 lg:grid-cols-3">
            {SCENES.map((id) => {
              const s = getScenario(id);
              if (!s) return null;
              return (
                <li key={id}>
                  <SeatingPlan scenario={s} className="h-56 rounded-card" />
                  <h3 className="mt-5 text-xl">{tx(s.title)}</h3>
                  <p className="mt-1.5 max-w-sm text-ink-soft">{tx(s.summary)}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className={`${wide} py-20 sm:py-32`} aria-labelledby="journey">
        <h2 id="journey" className="max-w-[17ch] text-4xl sm:text-6xl">
          Then go and have the real one.
        </h2>
        <ol className="mt-14 grid grid-cols-1 gap-10 sm:mt-20 lg:grid-cols-4 lg:gap-0">
          {JOURNEY.map(([title, text], i) => (
            <li key={title} className="relative pl-12 lg:pl-0 lg:pr-10 lg:pt-12">
              {i < JOURNEY.length - 1 ? (
                <span aria-hidden="true" className="absolute -bottom-10 left-[0.6875rem] top-3 w-0.5 bg-iris lg:bottom-auto lg:left-3 lg:right-0 lg:top-[0.6875rem] lg:h-0.5 lg:w-auto" />
              ) : null}
              <span
                aria-hidden="true"
                className={`absolute left-0 top-1 size-6 rounded-full lg:top-0 ${i === 2 ? "bg-iris" : "border-[3px] border-iris bg-ground"}`}
              />
              <h3 className="text-2xl">{title}</h3>
              <p className="mt-2 max-w-xs text-lg leading-relaxed text-ink-soft">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-surface" aria-labelledby="questions">
        <div className={`${wide} grid gap-10 py-20 sm:py-32 lg:grid-cols-[1fr_1.5fr] lg:gap-20`}>
          <h2 id="questions" className="text-4xl sm:text-6xl">
            Straight answers.
          </h2>
          <div className="border-t border-line">
            {QUESTIONS.map(([q, a]) => (
              <details key={q} className="group border-b border-line">
                <summary className="flex min-h-18 cursor-pointer list-none items-center justify-between gap-4 py-4 font-display text-xl font-semibold leading-snug [&::-webkit-details-marker]:hidden">
                  {q}
                  <Plus aria-hidden="true" className="size-6 shrink-0 text-iris transition-transform group-open:rotate-45" />
                </summary>
                <p className="max-w-xl pb-6 text-lg leading-relaxed text-ink-soft">{a}</p>
              </details>
            ))}
            <p className="mt-8 max-w-xl leading-relaxed text-ink-soft">
              Let Me Finish is an early concept. It hasn’t been clinically validated, and its lessons are still waiting for
              review by a qualified therapist. Every technique in it is optional, and what suits one person may not suit another.
            </p>
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-night text-on-night" aria-labelledby="begin">
        <span
          aria-hidden="true"
          className="dot-fill absolute -bottom-32 -right-28 size-80 rounded-full sm:-bottom-52 sm:-right-24 sm:size-[34rem]"
        />
        <div className={`${wide} relative pb-44 pt-20 sm:py-32`}>
          <h2 id="begin" className="max-w-[12ch] text-5xl sm:text-7xl">
            Take your time. We’ll wait.
          </h2>
          <ButtonLink href="/start" variant="night" size="lg" className="mt-10">
            Start as a guest
          </ButtonLink>
        </div>
      </section>

      <footer className={`${wide} flex flex-wrap items-center justify-between gap-3 py-8 text-ink-soft`}>
        <span>Your voice. Your words. Your pace.</span>
        <nav aria-label="Footer" className="flex gap-6">
          <Link className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-ink" href="/privacy">
            Privacy
          </Link>
          <Link className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-ink" href="/support">
            Support
          </Link>
        </nav>
      </footer>
    </div>
  );
}
