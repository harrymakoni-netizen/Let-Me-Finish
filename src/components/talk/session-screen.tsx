"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Mic, Phone } from "lucide-react";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Mark } from "@/components/brand";
import { ConsentCard } from "@/components/consent-card";
import { Ratings } from "@/components/ratings";
import { SceneArt } from "@/components/scene-art";
import { Button, ButtonLink, TextButton } from "@/components/ui/button";
import { Segmented, TextArea } from "@/components/ui/form";
import { BackLink, Callout } from "@/components/ui/layout";
import { partnerNames, type Scenario } from "@/lib/content/scenarios";
import {
  beginSession,
  resolveLaunch,
  sessionRecord,
  startOrResume,
  type Launch,
  type LiveSession,
} from "@/lib/conversation/launch";
import { fetchStatus } from "@/lib/conversation/partner-client";
import { useApp, useConsent, useData, useOnline, useTx } from "@/lib/hooks";
import { browserRecognitionAvailable } from "@/lib/speech/recognizer";
import { ring } from "@/lib/speech/ring";
import { englishVoices, loadVoices } from "@/lib/speech/speaker";
import type { ListenerManner, SelfRatings } from "@/lib/types";
import { cx } from "@/lib/util";
import { LiveConversation, turnRule } from "./live-conversation";

interface Capabilities {
  /** The browser can turn speech into text. */
  recognition: boolean;
  /** The browser has a voice to read replies with. Null until it has said. */
  voices: boolean | null;
  /** The AI partner can be reached. Null until the server has said. */
  ai: boolean | null;
}

/**
 * What this browser and the server can do. Each answer arrives on its own, so a
 * slow connection never makes a browser that can listen look like one that can't.
 */
function useCapabilities(): Capabilities {
  // Known at once: this only ever renders in the browser, after saved data has loaded.
  const [recognition] = useState(browserRecognitionAvailable);
  const [voices, setVoices] = useState<boolean | null>(null);
  const [ai, setAi] = useState<boolean | null>(null);
  const online = useOnline();

  useEffect(() => {
    let cancelled = false;
    void loadVoices().then((all) => {
      if (!cancelled) setVoices(englishVoices(all).length > 0);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    void fetchStatus().then((status) => {
      if (!cancelled) setAi(status.ai);
    });
    return () => {
      cancelled = true;
    };
  }, [online]);

  return { recognition, voices, ai };
}

export function SessionScreen() {
  const params = useSearchParams();
  const data = useApp((s) => s.data);
  const key = params.toString();
  const launch = useMemo(
    () =>
      resolveLaunch(
        {
          scenario: params.get("scenario"),
          scene: params.get("scene"),
          journey: params.get("journey"),
          resume: params.get("resume"),
          daily: params.get("daily"),
        },
        data,
      ),
    // The launch is fixed for a visit: later saves to the store must not rebuild it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );

  if (!launch) {
    return (
      <div className="mx-auto w-full max-w-2xl gutter py-16 sm:py-28">
        <h1 className="text-5xl">That conversation isn’t here</h1>
        <p className="mt-3 text-lg text-ink-soft">It may have been finished or removed. You can choose another scene.</p>
        <ButtonLink href="/talk" size="lg" className="mt-6">
          Choose a scene
        </ButtonLink>
      </div>
    );
  }
  return <Session key={key} launch={launch} />;
}

type Stage = "ready" | "connecting" | "live" | "wrapup";

interface Choices {
  mode: "voice" | "text";
  partner: "ai" | "scripted";
  /** Leave the unfinished conversation where it is, and begin the scene again. */
  fresh?: boolean;
}

function Session({ launch }: { launch: Launch }) {
  const router = useRouter();
  const caps = useCapabilities();
  const [stage, setStage] = useState<Stage>("ready");
  const [session, setSession] = useState<LiveSession | null>(null);
  const [recordedId, setRecordedId] = useState<string | null>(null);
  const [summary, setSummary] = useState<{ turns: number; seconds: number } | null>(null);
  const stopRing = useRef<(() => void) | null>(null);
  const pickUp = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scenario = launch.scenario;
  const isPhone = scenario.channel === "phone";

  const backHref = launch.journeyId ? `/journeys/view?id=${launch.journeyId}` : launch.fromDaily ? "/home" : "/talk";

  // Make sure nothing keeps running if this screen is torn down.
  useEffect(() => {
    return () => {
      stopRing.current?.();
      // Leaving while it rings must not start a conversation nobody can see.
      if (pickUp.current) clearTimeout(pickUp.current);
    };
  }, []);

  const begin = ({ fresh, ...choices }: Choices) => {
    const plan = fresh ? { ...launch, restore: null } : launch;
    // Another unfinished conversation is closed and recorded before a new one begins.
    const state = useApp.getState();
    const other = state.data.activeConversation;
    if (other && other.sessionId !== plan.restore?.sessionId) {
      const record = sessionRecord(other, state.data);
      if (record) state.finishRoleplay(record);
      else state.saveConversation(null);
    }

    const live = beginSession(plan, { ...choices, voiceAvailable: caps.voices === true });
    setSession(live);
    const go = () => {
      setStage("live");
      startOrResume(live.controller, Boolean(plan.restore));
    };
    const sounds = useApp.getState().data.settings.voice.sounds;
    if (isPhone && !plan.restore && scenario.whoStarts === "partner") {
      setStage("connecting");
      if (sounds) stopRing.current = ring(2400);
      pickUp.current = setTimeout(go, sounds ? 2400 : 900);
    } else if (isPhone && !plan.restore && scenario.whoStarts === "user") {
      setStage("connecting");
      if (sounds) stopRing.current = ring(12_000);
    } else {
      go();
    }
  };

  const answer = () => {
    stopRing.current?.();
    if (!session) return;
    setStage("live");
    startOrResume(session.controller, false);
  };

  if (stage === "ready") {
    return <ReadyPanel launch={launch} caps={caps} backHref={backHref} onBegin={begin} />;
  }

  if (stage === "connecting") {
    const incoming = scenario.whoStarts === "user";
    const who = partnerNames(scenario.partner).mid;
    return (
      <div className="stage flex flex-1 flex-col items-center justify-center px-6 py-16 text-center short:py-4">
        <h1 className="text-[min(2.625rem,13vw)] sm:text-6xl short:text-4xl" role="status">
          {incoming ? "Your phone is ringing" : `Calling ${who}`}
        </h1>
        <p className="mt-5 max-w-sm text-lg text-ink-soft short:mt-2 short:max-w-none">
          {incoming ? "Answer when you’re ready. You’ll speak first." : "They’ll pick up in a moment and speak first."}
        </p>
        {incoming ? (
          <button
            type="button"
            onClick={answer}
            className="mt-14 flex flex-col items-center gap-4 rounded-3xl p-2 font-display text-xl font-semibold short:mt-5 short:gap-2"
          >
            <span className="flex size-28 items-center justify-center rounded-full bg-voice text-on-voice short:size-20">
              <Phone aria-hidden="true" className="size-10" />
            </span>
            Answer
          </button>
        ) : (
          <span
            aria-hidden="true"
            className="mt-14 flex size-28 items-center justify-center rounded-full border-2 border-line-strong short:mt-5 short:size-20"
          >
            <Phone className="size-10" />
          </span>
        )}
        <ButtonLink href={backHref} variant="quiet" className="mt-6 short:mt-2">
          {incoming ? "Not now" : "Hang up"}
        </ButtonLink>
      </div>
    );
  }

  if (stage === "live" && session) {
    return (
      <LiveStage
        session={session}
        scenario={scenario}
        journeyId={launch.journeyId}
        onEnded={(turns, seconds) => {
          // Record the conversation the moment it ends, so closing the tab loses nothing.
          session.stopSaving();
          const state = useApp.getState();
          const record = sessionRecord(session.controller.snapshot(), state.data);
          if (record) {
            state.finishRoleplay(record);
            setRecordedId(record.id);
            setSummary({ turns, seconds });
            setStage("wrapup");
          } else {
            state.saveConversation(null);
            router.push(backHref);
          }
          session.controller.dispose();
        }}
      />
    );
  }

  return (
    <WrapUp
      scenario={scenario}
      recordedId={recordedId}
      summary={summary}
      doneHref={backHref}
      againHref={
        launch.journeyId
          ? `/talk/session?journey=${launch.journeyId}`
          : launch.custom
            ? "/talk"
            : `/talk/session?scenario=${scenario.id}`
      }
      fromDaily={Boolean(launch.fromDaily)}
    />
  );
}

function LiveStage({
  session,
  scenario,
  journeyId,
  onEnded,
}: {
  session: LiveSession;
  scenario: Scenario;
  journeyId?: string;
  onEnded: (turns: number, seconds: number) => void;
}) {
  const { controller } = session;
  const view = useSyncExternalStore(controller.subscribe, controller.getView, controller.getView);
  const ended = view.machine.phase === "ended";
  const handled = useRef(false);

  useEffect(() => {
    if (!ended || handled.current) return;
    handled.current = true;
    const turns = view.machine.messages.filter((m) => m.role === "user").length;
    const seconds = (Date.now() - new Date(view.startedAt).getTime()) / 1000;
    onEnded(turns, seconds);
  }, [ended, onEnded, view.machine.messages, view.startedAt]);

  // Leaving the page mid-conversation: save what there is, at once.
  useEffect(() => {
    const save = () => session.saveNow();
    window.addEventListener("pagehide", save);
    return () => {
      window.removeEventListener("pagehide", save);
      save();
    };
  }, [session]);

  if (ended) return null;
  return (
    <LiveConversation
      controller={controller}
      scenario={scenario}
      journeyId={journeyId}
      voiceCapable={controller.config.mode === "voice"}
      spoken={controller.config.speakReplies}
    />
  );
}

function ReadyPanel({
  launch,
  caps,
  backHref,
  onBegin,
}: {
  launch: Launch;
  caps: Capabilities;
  backHref: string;
  onBegin: (choices: Choices) => void;
}) {
  const tx = useTx();
  const scenario = launch.scenario;
  const profileMode = useData((d) => d.profile.mode);
  const manner = useData((d) => d.settings.partner.manner);
  const scriptedOnly = useData((d) => d.settings.partner.scriptedOnly);
  const speakReplies = useData((d) => d.settings.voice.speakReplies);
  const autoEnd = useData((d) => d.settings.voice.autoEnd);
  const updatePartner = useApp((s) => s.updatePartner);
  const updateProfile = useApp((s) => s.updateProfile);
  const voiceConsent = useConsent("voice");
  const aiConsent = useConsent("ai");
  const online = useOnline();

  const [wanted, setWanted] = useState<"voice" | "text">(launch.restore?.mode ?? profileMode);
  const canSpeak = caps.recognition;
  const mode: "voice" | "text" = wanted === "voice" && canSpeak && voiceConsent ? "voice" : "text";
  const aiReachable = caps.ai === true && online;
  const wantsAi = online && aiConsent && !scriptedOnly;
  // Started before the server has answered? Try the AI partner: the script takes over if it can't be reached.
  const partner: "ai" | "scripted" = wantsAi && caps.ai !== false ? "ai" : "scripted";
  const resuming = Boolean(launch.restore && launch.restore.messages.length > 0);
  const partnerName = partnerNames(scenario.partner);

  const beginLabel = resuming
    ? "Carry on"
    : scenario.channel === "phone"
      ? scenario.whoStarts === "user"
        ? "Wait for the call"
        : "Make the call"
      : "Start the conversation";

  const rule = turnRule(partnerName.start, mode === "voice" && autoEnd.enabled ? autoEnd.seconds : null);
  // Everything beside the stage lines up with the page's own margins.
  const side = "gutter lg:pl-14 lg:pr-[max(2rem,calc((100vw-74rem)/2+2rem))]";

  return (
    <div className="@container flex w-full flex-1 flex-col [--clear-bottom:10rem] lg:grid lg:grid-cols-[1.1fr_1fr] lg:grid-rows-[auto_auto_1fr]">
      {/* The scene is already waiting, on its stage. */}
      <div className="stage flex flex-col gutter pt-3 max-lg:order-1 max-lg:short:pb-6 lg:row-span-3 lg:pl-[max(2rem,calc((100vw-74rem)/2+2rem))] lg:pr-14 lg:pt-6">
        <div className="lg:sticky lg:top-6 lg:flex lg:min-h-[calc(100dvh-1.5rem)] lg:flex-col">
          <BackLink href={backHref}>Back</BackLink>
          <h1 className="mt-4 break-words text-[min(2.625rem,13vw)] sm:text-6xl max-lg:short:mt-0 max-lg:short:text-4xl lg:mt-8 xl:text-7xl">
            {tx(scenario.title)}
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-soft sm:text-xl sm:leading-relaxed max-lg:short:mt-2 max-lg:short:text-lg">
            {tx(scenario.setting)}
          </p>
          <p className="mt-4 max-w-xl max-lg:short:mt-2">
            You’ll be talking with <strong className="font-semibold">{partnerName.full}</strong>. {sceneNote(scenario)}
          </p>
          <div className="mt-10 flex flex-1 items-end max-lg:short:hidden lg:min-h-56">
            <SceneArt scenario={scenario} className="aspect-[5/3] w-full max-w-sm rounded-b-none max-sm:mx-auto lg:max-w-md" />
          </div>
        </div>
      </div>

      <section className={cx(side, "space-y-7 pt-9 max-lg:order-3 lg:pt-20")} aria-labelledby="how">
        <h2 id="how" className="text-[1.75rem] sm:text-3xl">
          How you’ll take part
        </h2>
        {resuming ? (
          <Callout tone="info" title="You were part-way through">
            <p>Everything said so far is still here. Carry on from where you stopped, or begin the scene again.</p>
            <TextButton onClick={() => onBegin({ mode, partner, fresh: true })}>Start again</TextButton>
          </Callout>
        ) : null}
        <Segmented
          legend="Speak or type"
          options={[
            { id: "voice", label: "Speak" },
            { id: "text", label: "Type" },
          ]}
          value={wanted}
          onChange={(next) => {
            setWanted(next);
            updateProfile({ mode: next });
          }}
        />
        {wanted === "voice" && !canSpeak ? (
          <Callout>
            <p>This browser can’t turn speech into text, so this conversation will be typed. Chrome, Edge and Safari can.</p>
          </Callout>
        ) : null}
        {wanted === "voice" && canSpeak ? (
          <ConsentCard
            purpose="voice"
            allowLabel="Allow speech recognition"
            alternative={
              <Button variant="quiet" onClick={() => setWanted("text")}>
                I’ll type instead
              </Button>
            }
          />
        ) : null}
        {mode === "voice" ? (
          <p className="flex items-start gap-2 text-[0.9375rem] text-ink-soft">
            <Mic aria-hidden="true" className="mt-1 size-4 shrink-0" />
            <span>
              Your browser will ask for the microphone when you start. You can switch to typing at any point.
              {speakReplies && caps.voices === false
                ? " This browser has no voice installed, so replies will be shown as text."
                : ""}
            </span>
          </p>
        ) : null}

        <div>
          <Segmented<ListenerManner>
            legend={`How ${partnerName.mid} comes across`}
            options={[
              { id: "warm", label: "Warm" },
              { id: "neutral", label: "Neutral" },
              { id: "brisk", label: "Brisk" },
            ]}
            value={manner}
            onChange={(next) => updatePartner({ manner: next })}
          />
          {partner === "scripted" ? (
            <p className="mt-2 text-[0.9375rem] text-ink-soft">This changes the AI partner. The script stays the same.</p>
          ) : manner === "brisk" ? (
            <p className="mt-2 text-[0.9375rem] text-ink-soft">
              Short and businesslike, like a busy day. They still never hurry you.
            </p>
          ) : null}
        </div>

        <div>
          <p className="font-semibold">{partner === "ai" ? "AI partner" : "Scripted partner"}</p>
          <p className="mt-0.5 text-[0.9375rem] text-ink-soft">
            {partner === "ai" && caps.ai
              ? "Replies are written by an AI that responds to what you actually say."
              : !online
                ? "You’re offline, so this scene follows a script. It works without a connection and sends nothing anywhere."
                : caps.ai === null
                  ? "Checking whether the AI partner is available…"
                  : !caps.ai
                    ? "This scene follows a script. It sends nothing anywhere."
                    : scriptedOnly
                      ? "You’ve chosen to keep conversations on this device, so this scene follows a script."
                      : "This scene will follow a script unless you switch on the AI partner below."}
          </p>
          {aiReachable && !scriptedOnly ? (
            <div className="mt-3">
              <ConsentCard purpose="ai" allowLabel="Use the AI partner" />
            </div>
          ) : null}
        </div>

        {/* With the largest text there is only room for the button in the bar below. */}
        <p className="hidden text-ink-soft @max-xs:block">{rule}</p>
      </section>

      {/* Never further away than the bottom of the screen, however tall the scene above. */}
      <div
        className={cx(
          side,
          "pinned safe-bottom sticky bottom-0 mt-9 border-t border-line bg-ground pt-3 max-lg:order-4 cramped:static",
          "max-lg:short:flex max-lg:short:items-center max-lg:short:gap-6 lg:static lg:border-0 lg:pb-0 lg:pt-0 lg:last:pb-14",
        )}
      >
        <Button size="lg" block className="max-lg:short:w-auto max-lg:short:shrink-0" onClick={() => onBegin({ mode, partner })}>
          {beginLabel}
        </Button>
        <p className="mt-3 text-center text-[0.9375rem] text-ink-soft @max-xs:hidden max-lg:mb-1 max-lg:short:mt-0 max-lg:short:text-left">
          {rule}
        </p>
      </div>

      {scenario.tryThis.length > 0 && !resuming ? (
        <section className={cx(side, "pt-9 max-lg:order-2 max-lg:short:pt-6 lg:pb-14 lg:pt-10")} aria-labelledby="ideas">
          <div className="border-line lg:border-t lg:pt-8">
            <h2 id="ideas" className="text-xl">
              Ideas, if you want one
            </h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-ink-soft marker:text-voice-art">
              {scenario.tryThis.map((idea) => (
                <li key={idea}>{tx(idea)}</li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
    </div>
  );
}

function sceneNote(scenario: Scenario): string {
  return `${scenario.channel === "phone" ? "It’s a phone call" : "It’s face to face"}, and takes about ${scenario.minutes} minutes at an easy pace.`;
}

function WrapUp({
  scenario,
  recordedId,
  summary,
  doneHref,
  againHref,
  fromDaily,
}: {
  scenario: Scenario;
  recordedId: string | null;
  summary: { turns: number; seconds: number } | null;
  doneHref: string;
  againHref: string;
  fromDaily: boolean;
}) {
  const tx = useTx();
  const router = useRouter();
  const rateRoleplay = useApp((s) => s.rateRoleplay);
  const setDailyStep = useApp((s) => s.setDailyStep);
  const keepsText = useConsent("transcripts");
  const days = useData((d) => d.settings.retention.transcriptDays);
  const [ratings, setRatings] = useState<SelfRatings>({});
  const [note, setNote] = useState("");

  // Coming from today's session, this counts as its conversation step.
  useEffect(() => {
    if (fromDaily) setDailyStep("talk", "done");
  }, [fromDaily, setDailyStep]);

  // The conversation was scrolled to its end; this is a new screen, so start at its top.
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  const finish = (href: string) => {
    if (recordedId && (Object.keys(ratings).length > 0 || note.trim())) rateRoleplay(recordedId, ratings, note);
    router.push(href);
  };
  const minutes = summary ? Math.max(1, Math.round(summary.seconds / 60)) : 0;

  return (
    <div className="flex-1">
      <div className="stage gutter py-14 sm:py-24">
        <div className="mx-auto max-w-4xl">
          <h1 ref={headingRef} tabIndex={-1} className="text-[min(3rem,14vw)] outline-none sm:text-7xl lg:text-8xl">
            You saw it through
          </h1>
          {summary ? (
            <>
              {/* One fermata for every turn they took. */}
              <div aria-hidden="true" className="mt-10 flex flex-wrap gap-x-4 gap-y-5">
                {Array.from({ length: Math.min(summary.turns, 60) }, (_, i) => (
                  <Mark key={i} className="w-14" />
                ))}
              </div>
              <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink-soft sm:text-xl sm:leading-relaxed">
                {tx(scenario.title)}. You took {summary.turns} {summary.turns === 1 ? "turn" : "turns"} in about {minutes}{" "}
                {minutes === 1 ? "minute" : "minutes"}, at your own pace.
              </p>
            </>
          ) : null}
        </div>
      </div>

      <div className="gutter py-10 sm:py-14">
        <div className="mx-auto max-w-4xl">
          <section aria-labelledby="felt">
            <h2 id="felt" className="text-2xl">
              How was that for you?
            </h2>
            <p className="mt-1 text-ink-soft">
              Entirely optional, and only ever your own view. Nothing about your speech was measured.
            </p>
            <div className="mt-8 space-y-9">
              <Ratings about="moment" value={ratings} onChange={setRatings} />
              <TextArea
                label="Anything you’d like to remember?"
                optional
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={1000}
                rows={3}
              />
            </div>
          </section>
          <div className="mt-10 flex flex-wrap gap-2">
            <Button size="lg" onClick={() => finish(doneHref)}>
              Done
            </Button>
            <Button size="lg" variant="secondary" onClick={() => finish(againHref)}>
              Have another go
            </Button>
          </div>
          <p className="mt-6 text-[0.9375rem] text-ink-soft">
            {keepsText
              ? days === 0
                ? "The words of this conversation are saved on this device until you delete them. You’ll find them in Progress."
                : `The words of this conversation are saved on this device for ${days} days. You’ll find them in Progress.`
              : "The words of this conversation have not been kept."}
          </p>
        </div>
      </div>
    </div>
  );
}
