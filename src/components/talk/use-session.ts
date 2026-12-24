"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { ConversationController } from "@/lib/conversation/controller";
import {
  beginSession,
  resolveLaunch,
  sessionRecord,
  startOrResume,
  type Launch,
  type LaunchChoices,
  type LiveSession,
} from "@/lib/conversation/launch";
import { ring } from "@/lib/speech/ring";
import { useApp } from "@/lib/store";
import type { RoleplaySession } from "@/lib/types";

/** What the address bar asks for, and a way to have the same thing once more. */
export function useLaunch() {
  const router = useRouter();
  const params = useSearchParams();
  const data = useApp((s) => s.data);
  const [visit, setVisit] = useState(0);
  const key = `${params.toString()}#${visit}`;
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

  const again = () => {
    if (!launch) return;
    // Going to the address they are already at would leave the finished screen where it is.
    if (!params.get("resume")) {
      setVisit((n) => n + 1);
      window.scrollTo({ top: 0 });
    } else if (launch.journeyId) router.push(`/talk/session?journey=${launch.journeyId}`);
    else router.push(launch.custom ? "/talk" : `/talk/session?scenario=${launch.scenario.id}`);
  };

  return { key, launch, again };
}

export type Stage = "ready" | "connecting" | "live" | "wrapup";

/**
 * The life of one conversation, from "ready when you are" to "how was that?".
 * Adults and children see different screens, but this part is the same.
 */
export function useSession(launch: Launch, onNothingSaid: () => void) {
  const [stage, setStage] = useState<Stage>("ready");
  const [session, setSession] = useState<LiveSession | null>(null);
  const [record, setRecord] = useState<RoleplaySession | null>(null);
  const stopRing = useRef<(() => void) | null>(null);
  const pickUp = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { scenario } = launch;

  // Make sure nothing keeps running if this screen is torn down.
  useEffect(() => {
    return () => {
      stopRing.current?.();
      // Leaving while it rings must not start a conversation nobody can see.
      if (pickUp.current) clearTimeout(pickUp.current);
    };
  }, []);

  /** Call from a tap. `fresh` leaves an unfinished conversation where it is, and starts the scene again. */
  const begin = ({ fresh, ...choices }: LaunchChoices & { fresh?: boolean }) => {
    const plan = fresh ? { ...launch, restore: null } : launch;
    // Another unfinished conversation is closed and recorded before a new one begins.
    const state = useApp.getState();
    const other = state.data.activeConversation;
    if (other && other.sessionId !== plan.restore?.sessionId) {
      const unfinished = sessionRecord(other, state.data);
      if (unfinished) state.finishRoleplay(unfinished);
      else state.saveConversation(null);
    }

    const live = beginSession(plan, choices);
    setSession(live);
    const go = () => {
      setStage("live");
      startOrResume(live.controller, Boolean(plan.restore));
    };
    if (scenario.channel !== "phone" || plan.restore) return go();

    const { sounds } = useApp.getState().data.settings.voice;
    setStage("connecting");
    if (scenario.whoStarts === "partner") {
      if (sounds) stopRing.current = ring(2400);
      pickUp.current = setTimeout(go, sounds ? 2400 : 900);
    } else if (sounds) {
      stopRing.current = ring(12_000);
    }
  };

  /** Pick up a phone that is ringing for them. */
  const answer = () => {
    stopRing.current?.();
    if (!session) return;
    setStage("live");
    startOrResume(session.controller, false);
  };

  /** Record the conversation the moment it ends, so closing the tab loses nothing. */
  const finish = () => {
    if (!session) return;
    session.stopSaving();
    const state = useApp.getState();
    const done = sessionRecord(session.controller.snapshot(), state.data);
    if (done) {
      state.finishRoleplay(done);
      setRecord(done);
      setStage("wrapup");
    } else {
      state.saveConversation(null);
      onNothingSaid();
    }
    session.controller.dispose();
  };

  return { stage, session, record, begin, answer, finish };
}

/** Follow a conversation while it happens: keep it saved, and say when it is over. */
export function useLiveView(session: LiveSession, onEnded: () => void) {
  const { controller } = session;
  const view = useSyncExternalStore(controller.subscribe, controller.getView, controller.getView);
  const ended = view.machine.phase === "ended";
  const handled = useRef(false);

  useEffect(() => {
    if (!ended || handled.current) return;
    handled.current = true;
    onEnded();
  }, [ended, onEnded]);

  // Leaving the page mid-conversation: save what there is, at once.
  useEffect(() => {
    const save = () => session.saveNow();
    window.addEventListener("pagehide", save);
    return () => {
      window.removeEventListener("pagehide", save);
      save();
    };
  }, [session]);

  return view;
}

/** Leaving the tab or the screen pauses everything: no microphone runs unseen. */
export function usePauseWhenHidden(controller: ConversationController) {
  const shown = useRef(false);
  useEffect(() => {
    shown.current = true;
    const onVisibility = () => {
      if (document.visibilityState === "hidden") controller.suspend();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onVisibility);
      // The screen itself is going away (navigation): same rule. React's
      // development-mode rehearsal remounts at once, so wait a tick to be sure.
      shown.current = false;
      setTimeout(() => {
        if (!shown.current) controller.suspend();
      }, 0);
    };
  }, [controller]);
}

/** Stop the screen dimming mid-pause; a sleeping phone would cut the microphone. */
export function useKeepAwake(active: boolean) {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;
    navigator.wakeLock
      .request("screen")
      .then((sentinel) => {
        if (cancelled) void sentinel.release();
        else lock = sentinel;
      })
      .catch(() => {
        /* not allowed right now; carry on without it */
      });
    return () => {
      cancelled = true;
      void lock?.release().catch(() => {});
    };
  }, [active]);
}

/**
 * When the main action changes, keep the keyboard on it: Space or Enter is then
 * always "the next thing", including "I'm finished". Someone who has moved to
 * another part of the page is left where they are.
 */
export function useFollowFocus(focusKey: string, place: () => void) {
  const latest = useRef(place);
  useEffect(() => {
    latest.current = place;
  });
  useEffect(() => {
    const active = document.activeElement;
    const adrift = !active || active === document.body || active.closest("[data-turn-panel]") !== null;
    if (adrift) latest.current();
  }, [focusKey]);
}

/** Start keyboard and screen-reader users at the top of a screen that has replaced a scrolled one. */
export function useFreshStart<T extends HTMLElement = HTMLHeadingElement>() {
  const target = useRef<T>(null);
  const land = useCallback(() => {
    window.scrollTo({ top: 0 });
    target.current?.focus({ preventScroll: true });
  }, []);
  useEffect(land, [land]);
  return target;
}
