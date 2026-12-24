"use client";

import { useRouter } from "next/navigation";
import { Check, Pause, Play, SkipForward, Speech, Square, Volume2 } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { DOT, KIDS_GAMES } from "@/lib/content/kids";
import { partnerNames, sceneWords, type Scenario } from "@/lib/content/scenarios";
import { prepareVoice, type Launch, type LiveSession } from "@/lib/conversation/launch";
import type { MachineEvent } from "@/lib/conversation/machine";
import { useApp, useData, useTx } from "@/lib/hooks";
import { count, msg, t } from "@/lib/i18n";
import type { Felt, RoleplaySession } from "@/lib/types";
import { cx } from "@/lib/util";
import { Mark } from "../brand";
import { SceneArt } from "../scene-art";
import { SideButton, TurnButton } from "../talk/live-conversation";
import { Ringing } from "../talk/session-screen";
import {
  useFollowFocus,
  useFreshStart,
  useKeepAwake,
  useLaunch,
  useLiveView,
  usePauseWhenHidden,
  useSession,
} from "../talk/use-session";
import { Button, ButtonLink } from "../ui/button";
import { BackLink } from "../ui/layout";
import { Dot, DotFace, type Mood } from "./dot";
import { DotSays, Listen, useNarrator } from "./narrator";

/**
 * A pretend conversation for a child. One bubble at a time, read aloud, and one
 * big pink button. Nothing listens, nothing is typed, and nothing hurries them.
 */
export function KidsSession() {
  const { key, launch, again } = useLaunch();
  if (!launch)
    return (
      <div className="stage flex flex-1 flex-col items-center justify-center gap-6 gutter py-16 text-center">
        <Dot className="w-32 text-line-strong" />
        <h1 className="text-4xl sm:text-5xl">{t("That one isn’t here")}</h1>
        <ButtonLink href="/talk" variant="voice" size="lg">
          {t("Choose another")}
        </ButtonLink>
      </div>
    );
  return <Session key={key} launch={launch} onAgain={again} />;
}

function Session({ launch, onAgain }: { launch: Launch; onAgain: () => void }) {
  const router = useRouter();
  const { scenario } = launch;
  const backHref = KIDS_GAMES.some((g) => g.id === scenario.id) ? "/practice" : "/talk";
  const { stage, session, record, begin, answer, finish } = useSession(launch, () => router.push(backHref));

  if (stage === "ready")
    return (
      <Ready launch={launch} backHref={backHref} onBegin={(fresh) => begin({ mode: "aloud", partner: "scripted", fresh })} />
    );
  if (stage === "connecting") return <Ringing scenario={scenario} backHref={backHref} onAnswer={answer} />;
  if (stage === "live" && session) return <Live session={session} scenario={scenario} onEnded={finish} />;
  return <HowWasThat record={record} scenario={scenario} backHref={backHref} onAgain={onAgain} />;
}

/** How many times Dot explains the pink button before it can go without saying. */
const EXPLAIN = 3;

function Ready({ launch, backHref, onBegin }: { launch: Launch; backHref: string; onBegin: (fresh?: boolean) => void }) {
  const { scenario } = launch;
  const words = sceneWords(scenario, useTx());
  const narrator = useNarrator();
  const resuming = Boolean(launch.restore && launch.restore.messages.length > 0);
  const isNew = useData((d) => d.roleplays.length < EXPLAIN);
  const lines = [words.setting, words.userOpensWith, isNew ? t(DOT.how) : undefined].filter((x) => x !== undefined);

  // The recordings can be on their way while this is being read.
  useEffect(() => prepareVoice(scenario), [scenario]);

  return (
    <div className="stage @container flex flex-1 flex-col gutter">
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col pt-3">
        <BackLink href={backHref}>{t("Back")}</BackLink>
        <div className="my-auto grid grid-cols-1 items-center gap-x-12 gap-y-6 py-6 short:py-2 lg:grid-cols-[5fr_6fr]">
          <SceneArt scenario={scenario} className="mx-auto aspect-[5/3] w-full max-w-xs short:hidden sm:max-w-sm lg:max-w-none" />
          <div className="max-lg:text-center">
            <h1 className="break-words text-4xl sm:text-5xl short:text-3xl lg:text-6xl">{words.title}</h1>
            <DotSays narrator={narrator} lines={lines} className="mt-7 text-left short:mt-3" />
          </div>
        </div>
      </div>
      <div className="pinned safe-bottom sticky bottom-0 gutter-out border-t border-line bg-ground gutter pt-3 cramped:static">
        <div className="mx-auto flex max-w-5xl justify-center gap-3 max-sm:flex-col">
          <Button variant="voice" size="lg" className="w-full max-w-md max-sm:max-w-none" onClick={() => onBegin()}>
            {resuming ? t("Carry on") : t("Let’s go!")}
          </Button>
          {resuming ? (
            <Button variant="secondary" size="lg" onClick={() => onBegin(true)}>
              {t("Start again")}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Live({ session, scenario, onEnded }: { session: LiveSession; scenario: Scenario; onEnded: () => void }) {
  const { controller, speaker } = session;
  const m = useLiveView(session, onEnded).machine;
  const words = sceneWords(scenario, useTx());
  const { start: who } = partnerNames(scenario);
  const narrator = useNarrator();
  const primary = useRef<HTMLButtonElement>(null);

  usePauseWhenHidden(controller);
  useKeepAwake(m.phase !== "ended" && !m.paused);
  useFollowFocus(`${m.phase}:${m.paused}`, () => primary.current?.focus({ preventScroll: true }));

  if (m.phase === "ended") return null;

  const line = [...m.messages].reverse().find((x) => x.role === "partner")?.text;
  const theirs = m.phase === "ai_responding";
  const yours = m.phase === "user_turn_open";
  const firstTurn = yours && !m.messages.some((x) => x.role === "user");
  const idea = firstTurn ? words.tryThis[0] : undefined;
  const spoken = controller.config.speakReplies;

  // Everything a child presses quiets Dot first, so nobody talks over anybody.
  const press = (event: MachineEvent) => () => {
    narrator.hush();
    controller.dispatch(event);
  };
  const quietPartner = () => speaker?.cancel();

  return (
    <div className="stage flex flex-1 flex-col">
      <header className="@container">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 gutter py-2">
          <h1 className="line-clamp-2 min-w-0 leading-snug text-ink-soft @max-[21.5rem]:sr-only sm:text-lg">{words.title}</h1>
          <div className="-mr-3 flex shrink-0 @max-[21.5rem]:-ml-3 @max-[21.5rem]:w-full @max-[21.5rem]:justify-between">
            {m.paused ? null : (
              <TopButton icon={<Pause aria-hidden="true" className="size-5" />} onClick={press({ type: "PAUSE" })}>
                {t("Pause")}
              </TopButton>
            )}
            <TopButton icon={<Square aria-hidden="true" className="size-4" />} onClick={press({ type: "STOP" })}>
              {t("Stop")}
            </TopButton>
          </div>
        </div>
      </header>

      <div className="mx-auto my-auto grid w-full max-w-5xl grid-cols-1 items-center gap-x-12 gap-y-5 gutter py-5 short:py-2 lg:grid-cols-[5fr_7fr]">
        <SceneArt scenario={scenario} className="mx-auto aspect-[5/3] w-full max-w-56 short:hidden sm:max-w-xs lg:max-w-none" />
        <div aria-live={spoken ? "off" : "polite"}>
          {line ? (
            <div key={line} className="rise relative rounded-3xl bg-surface p-5 sm:p-7 short:px-6 short:py-3">
              {/* The bubble comes from the picture: above it on a phone, beside it on a wide screen. */}
              <span
                aria-hidden="true"
                className="absolute -top-2 left-1/2 size-6 -translate-x-1/2 rotate-45 rounded-sm bg-surface short:hidden lg:-left-2 lg:top-1/2 lg:translate-x-0"
              />
              <p className="text-ink-soft">{who}</p>
              <p className="mt-1 break-words font-display text-2xl leading-snug sm:text-[2rem] sm:leading-snug short:mt-0 short:text-2xl short:leading-snug">
                {line}
              </p>
            </div>
          ) : (
            <p className="text-center font-display text-2xl leading-snug sm:text-[2rem] sm:leading-snug lg:text-left">
              {words.userOpensWith}
            </p>
          )}
          {idea && !m.paused ? (
            <div className="rise mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-3xl border-2 border-dashed border-line-strong p-4 sm:px-6 short:mt-2 short:py-2">
              <Dot
                mood={narrator.saying.length ? "talking" : "hello"}
                className="w-14 shrink-0 text-line-strong short:hidden max-sm:hidden"
              />
              <p className="min-w-0 flex-1 basis-40 text-lg leading-snug">{idea}</p>
              <Listen narrator={narrator} lines={[idea]} onPress={quietPartner} />
            </div>
          ) : null}
        </div>
      </div>

      <section
        data-turn-panel
        aria-label={t("Your turn")}
        className="pinned @container safe-bottom sticky bottom-0 border-t border-line bg-ground gutter pt-4 short:pt-2 cramped:relative"
      >
        {m.paused ? (
          <Moment
            title={t("Having a rest")}
            detail={t("Take as long as you like.")}
            control={
              <TurnButton ref={primary} icon={<Play aria-hidden="true" className="size-9" />} onClick={press({ type: "RESUME" })}>
                {t("Carry on")}
              </TurnButton>
            }
          />
        ) : theirs ? (
          <Moment
            title={t("{name} is talking.", { name: who })}
            control={
              <TurnButton
                ref={primary}
                solid={false}
                icon={<SkipForward aria-hidden="true" className="size-9" />}
                onClick={press({ type: "OPEN_TURN" })}
              >
                {m.sceneClosed ? t("Skip") : t("Skip to my turn")}
              </TurnButton>
            }
          />
        ) : yours ? (
          <Moment
            mood="listening"
            title={t("It’s your turn!")}
            detail={t("Say it out loud, then press the pink button.")}
            control={
              <TurnButton
                ref={primary}
                held
                icon={<Check aria-hidden="true" className="size-10" strokeWidth={2.5} />}
                onClick={press({ type: "FINISH_TURN" })}
              >
                {t("I’m finished")}
              </TurnButton>
            }
            right={
              spoken && line ? (
                <SideButton
                  icon={<Volume2 aria-hidden="true" className="size-6" />}
                  onClick={() => {
                    narrator.hush();
                    controller.hearAgain();
                  }}
                >
                  {t("Hear it again")}
                </SideButton>
              ) : null
            }
          />
        ) : (
          <Moment
            mood="happy"
            title={m.sceneClosed ? t("The end!") : t("Ready when you are.")}
            control={
              <TurnButton
                ref={primary}
                icon={<Check aria-hidden="true" className="size-10" strokeWidth={2.5} />}
                onClick={press(m.sceneClosed ? { type: "STOP" } : { type: "OPEN_TURN" })}
              >
                {m.sceneClosed ? t("All done") : t("Start my turn")}
              </TurnButton>
            }
            right={
              m.sceneClosed ? (
                <SideButton icon={<Speech aria-hidden="true" className="size-6" />} onClick={press({ type: "OPEN_TURN" })}>
                  {t("Keep talking")}
                </SideButton>
              ) : null
            }
          />
        )}
      </section>
    </div>
  );
}

function TopButton({ icon, children, onClick }: { icon: ReactNode; children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex min-h-12 items-center gap-2 rounded-xl px-4 font-semibold text-ink-soft transition-colors hover:bg-surface hover:text-ink"
    >
      {icon}
      {children}
    </button>
  );
}

/** What is happening now, and the one thing to press. Dot keeps them company on the left. */
function Moment({
  title,
  detail,
  mood = "hello",
  control,
  right,
}: {
  title: string;
  detail?: string;
  mood?: Mood;
  control: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-5xl short:flex short:items-center short:justify-between short:gap-6">
      <div className="text-center short:text-left">
        <p role="status" className="font-display text-xl font-semibold sm:text-2xl">
          {title}
        </p>
        {detail ? <p className="text-ink-soft @max-xs:sr-only short:sr-only">{detail}</p> : null}
      </div>
      <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-3 @max-xs:mt-2 short:mt-0">
        <span className="flex justify-center short:hidden">
          <Dot mood={mood} className="w-16 text-line-strong @max-2xs:hidden sm:w-20" />
        </span>
        <span className="col-start-2">{control}</span>
        <span className="flex justify-center">{right}</span>
      </div>
    </div>
  );
}

const FACES: { id: Felt; label: string; mood: Mood }[] = [
  { id: "good", label: msg("Good"), mood: "happy" },
  { id: "okay", label: msg("Okay"), mood: "okay" },
  { id: "hard", label: msg("Hard"), mood: "hard" },
];

function HowWasThat({
  record,
  scenario,
  backHref,
  onAgain,
}: {
  record: RoleplaySession | null;
  scenario: Scenario;
  backHref: string;
  onAgain: () => void;
}) {
  const { title } = sceneWords(scenario, useTx());
  const setFelt = useApp((s) => s.setFelt);
  const [felt, setChosen] = useState<Felt | null>(null);
  const narrator = useNarrator();
  const heading = useFreshStart();
  const line = t(felt === null ? DOT.feeling : felt === "hard" ? DOT.hard : DOT.thanks);

  return (
    <div className="stage flex flex-1 flex-col gutter py-10 sm:py-16">
      <div className="mx-auto w-full max-w-3xl">
        <h1 ref={heading} tabIndex={-1} className="text-5xl outline-none sm:text-7xl">
          {t("All done!")}
        </h1>
        {record ? (
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
            {/* One for every turn they took. */}
            <span aria-hidden="true" className="flex flex-wrap gap-2.5">
              {Array.from({ length: Math.min(record.userTurns, 24) }, (_, i) => (
                <Mark key={i} className="w-10" />
              ))}
            </span>
            <p className="text-lg text-ink-soft">
              {title}. {count(record.userTurns, "You took {n} turn.", "You took {n} turns.")}
            </p>
          </div>
        ) : null}

        <DotSays
          narrator={narrator}
          lines={[line]}
          mood={felt === null ? "listening" : felt === "hard" ? "caring" : "happy"}
          className="mt-9"
        />
        <div role="group" aria-label={t(DOT.feeling)} className="mt-6 grid grid-cols-3 gap-3 sm:gap-4">
          {FACES.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={felt === f.id}
              onClick={() => {
                narrator.hush();
                setChosen(f.id);
                if (record) setFelt(record.id, f.id);
              }}
              className={cx(
                "flex min-w-0 flex-col items-center gap-3 rounded-card border-2 p-3 font-display text-lg font-semibold transition-colors sm:p-6 sm:text-2xl",
                felt === f.id ? "border-voice bg-surface" : "border-line-strong hover:bg-surface",
              )}
            >
              <svg viewBox="-36 -36 72 72" aria-hidden="true" className="w-full max-w-16 forced-color-adjust-auto sm:max-w-24">
                <DotFace mood={f.mood} />
              </svg>
              {t(f.label)}
            </button>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <ButtonLink href={backHref} variant="voice" size="lg">
            {t("Something else")}
          </ButtonLink>
          <Button variant="secondary" size="lg" onClick={onAgain}>
            {t("Again")}
          </Button>
          {felt === "hard" ? (
            <ButtonLink href="/support" variant="secondary" size="lg">
              {t("Help")}
            </ButtonLink>
          ) : null}
        </div>
      </div>
    </div>
  );
}
