"use client";

import {
  Check,
  Eye,
  EyeOff,
  Flag,
  Keyboard,
  Mic,
  Pause,
  Pencil,
  Phone,
  Play,
  RotateCcw,
  SkipForward,
  Square,
  StickyNote,
  UserRound,
} from "lucide-react";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ComponentProps, type ReactNode } from "react";
import { Arc } from "@/components/brand";
import { ReportDialog } from "@/components/report-dialog";
import { SupportPanel } from "@/components/support-panel";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Callout } from "@/components/ui/layout";
import { SUPPORT_OPTIONS, labelFor } from "@/lib/content/options";
import { partnerNames, type Scenario } from "@/lib/content/scenarios";
import type { ConversationController } from "@/lib/conversation/controller";
import type { MachineState } from "@/lib/conversation/machine";
import { ASIDE_PREFIX } from "@/lib/conversation/machine";
import { useApp, useData, useTx } from "@/lib/hooks";
import type { ChatMessage } from "@/lib/types";
import { cx } from "@/lib/util";

/** What ends a turn, said truthfully for the settings in force. */
export function turnRule(partnerName: string, autoEndSeconds: number | null): string {
  return autoEndSeconds === null
    ? `${partnerName} replies only after you press “I’m finished”. Silence never ends your turn.`
    : `Your turn ends when you press “I’m finished”, or after ${autoEndSeconds} seconds of silence once you’ve spoken, as you chose in Settings.`;
}

/**
 * The live conversation.
 *
 * One rule shapes this screen: the mark at the bottom is always the person's
 * next move. An arc held over a solid dot means the moment is theirs; a hollow
 * dot means the partner has it. While their turn is open the dot is "I'm
 * finished", and nothing else on the page can end their turn.
 */
export function LiveConversation({
  controller,
  scenario,
  journeyId,
  voiceCapable,
  spoken,
}: {
  controller: ConversationController;
  scenario: Scenario;
  journeyId?: string;
  /** A microphone is in play for this session. */
  voiceCapable: boolean;
  /** Replies are being read aloud by the partner's voice. */
  spoken: boolean;
}) {
  const view = useSyncExternalStore(controller.subscribe, controller.getView, controller.getView);
  const m = view.machine;
  const tx = useTx();
  const [report, setReport] = useState<{ open: boolean; context?: string }>({ open: false });
  const [notesOpen, setNotesOpen] = useState(false);
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);
  const { start: partnerName, isName } = partnerNames(scenario.partner);

  usePauseWhenHidden(controller);
  useKeepAwake(m.phase !== "ended" && !m.paused);

  // Keep the newest words in view, just above the turn panel.
  const lastCount = m.messages.length + (m.reply?.text ? 1 : 0);
  useEffect(() => {
    window.scrollTo({ top: document.documentElement.scrollHeight });
  }, [lastCount, m.reply?.text, m.phase, view.supportSuggested]);

  const lastUserId = [...m.messages].reverse().find((x) => x.role === "user")?.id;
  const canEditLast = !m.paused && (m.phase === "idle" || (m.phase === "user_turn_open" && !m.draft && !m.interim));
  const streaming = m.phase === "ai_responding" && m.reply && !m.reply.complete ? m.reply.text : "";

  return (
    <div className="stage flex flex-1 flex-col">
      {/* Pause and End stay within reach however long the conversation gets. */}
      <header className="@container sticky top-0 z-10 border-b border-line bg-ground">
        <div className="mx-auto flex w-full max-w-[74rem] items-center justify-between gap-3 px-4 py-2.5 @max-xs:flex-col @max-xs:items-stretch @max-xs:gap-0.5 @max-xs:py-1.5 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-ink font-display text-lg font-semibold text-ground max-sm:hidden"
            >
              {scenario.channel === "phone" ? (
                <Phone className="size-4" />
              ) : isName ? (
                partnerName.charAt(0)
              ) : (
                <UserRound className="size-5" />
              )}
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-base leading-snug! @max-xs:sr-only sm:text-lg">{tx(scenario.title)}</h1>
              <p className="truncate text-sm text-ink-soft">
                {partnerName}, {view.partner === "ai" ? "AI partner" : "scripted partner"}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 gap-1 max-sm:-mr-3 @max-xs:-ml-3 @max-xs:justify-between sm:gap-2">
            <HeaderButton
              className="lg:hidden"
              icon={<StickyNote aria-hidden="true" className="size-4" />}
              label="Notes"
              onClick={() => setNotesOpen(true)}
            />
            {m.paused ? null : (
              <HeaderButton
                icon={<Pause aria-hidden="true" className="size-4" />}
                label="Pause"
                onClick={() => controller.dispatch({ type: "PAUSE" })}
              />
            )}
            <HeaderButton
              icon={<Square aria-hidden="true" className="size-4" />}
              label="End"
              onClick={() => controller.dispatch({ type: "STOP" })}
            />
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[74rem] flex-1 lg:gap-12 lg:px-8">
        <div className="flex min-w-0 flex-1 flex-col px-4 sm:px-8 lg:px-0">
          {view.notice ? (
            <Callout tone="note" role="status" className="mt-4">
              <p>{view.notice}</p>
            </Callout>
          ) : null}

          <div
            role="log"
            aria-label="Conversation"
            // When the partner's voice is reading replies aloud, a screen reader
            // announcing them as well would say everything twice.
            aria-live={spoken ? "off" : "polite"}
            className="flex min-h-40 flex-1 flex-col justify-end space-y-7 py-8"
          >
            {m.messages.length === 0 && !streaming ? (
              <p className="max-w-md self-center text-center font-display text-xl font-semibold leading-snug text-ink-soft">
                {scenario.whoStarts === "user" ? scenario.userOpensWith : `${partnerName} will speak first.`}
              </p>
            ) : null}
            {m.messages.map((message) => (
              <Line
                key={message.id}
                message={message}
                partnerName={partnerName}
                onFlag={() => setReport({ open: true, context: message.text })}
                onEdit={
                  canEditLast && message.id === lastUserId ? () => setEditing({ id: message.id, text: message.text }) : undefined
                }
                editing={editing?.id === message.id ? editing.text : null}
                onEditChange={(text) => setEditing((e) => (e ? { ...e, text } : e))}
                onEditCancel={() => setEditing(null)}
                onEditSave={() => {
                  if (editing) controller.dispatch({ type: "EDIT_LAST", text: editing.text });
                  setEditing(null);
                }}
              />
            ))}
            {streaming ? (
              <div className="max-w-[34rem]" aria-hidden="true">
                <p className="text-sm text-ink-soft">{partnerName}</p>
                <p className="mt-1 font-display text-[1.375rem] leading-relaxed sm:text-2xl sm:leading-relaxed">{streaming}</p>
              </div>
            ) : null}
            {view.supportSuggested ? <SupportPanel /> : null}
          </div>

          <TurnPanel
            controller={controller}
            state={m}
            partnerName={partnerName}
            voiceCapable={voiceCapable}
            onUseScripted={() => controller.useScriptedPartner("Carrying on with the scripted partner.")}
            isAi={view.partner === "ai"}
          />
        </div>

        {/* Wide screens: notes sit beside the conversation the whole time. */}
        <aside aria-label="Your notes" className="hidden w-72 shrink-0 lg:block">
          <div className="sticky top-20 mt-8 max-h-[calc(100dvh-7rem)] overflow-y-auto rounded-card bg-surface p-6">
            <Notes scenario={scenario} journeyId={journeyId} />
          </div>
        </aside>
      </div>

      <Dialog open={notesOpen} onClose={() => setNotesOpen(false)} title="Your notes">
        <Notes scenario={scenario} journeyId={journeyId} />
      </Dialog>
      <ReportDialog
        open={report.open}
        onClose={() => setReport({ open: false })}
        defaultKind="partner_reply"
        context={report.context}
      />
    </div>
  );
}

function HeaderButton({ icon, label, className, ...rest }: { icon: ReactNode; label: string } & ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cx(
        "inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-[0.9375rem] font-semibold text-ink-soft transition-colors hover:bg-surface hover:text-ink sm:px-4",
        className,
      )}
      {...rest}
    >
      <span className="max-sm:hidden">{icon}</span>
      {label}
    </button>
  );
}

/** What the person wanted beside them: their plan, their words, a few ideas. */
function Notes({ scenario, journeyId }: { scenario: Scenario; journeyId?: string }) {
  const tx = useTx();
  const plan = useData((d) => d.journeys.find((j) => j.id === journeyId)?.plan);
  const words = useData((d) => d.profile.personalWords);
  const aim = plan?.message;
  return (
    <div className="space-y-6">
      {aim ? (
        <div>
          <h2 className="text-base">What you want to get across</h2>
          <p className="mt-1.5 whitespace-pre-wrap break-words">{aim}</p>
        </div>
      ) : null}
      {plan?.supports.length ? (
        <div>
          <h2 className="text-base">Leaning on</h2>
          <ul className="mt-1.5 space-y-1.5 text-ink-soft">
            {plan.supports.map((id) => (
              <li key={id}>{tx(labelFor(SUPPORT_OPTIONS, id))}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {words.length ? (
        <div>
          <h2 className="text-base">Your words</h2>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {words.map((w) => (
              <li key={w.id} className="yours max-w-full break-words rounded-lg px-3 py-1 text-[0.9375rem] font-semibold">
                {w.text}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {scenario.tryThis.length ? (
        <div>
          <h2 className="text-base">Ideas, if you want one</h2>
          <ul className="mt-1.5 space-y-2 text-ink-soft">
            {scenario.tryThis.map((idea) => (
              <li key={idea}>{tx(idea)}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {!aim && !words.length && !scenario.tryThis.length ? (
        <p className="text-ink-soft">Words you save in Practice, and the plan from a journey, will be here beside you.</p>
      ) : null}
    </div>
  );
}

function Line({
  message,
  partnerName,
  onFlag,
  onEdit,
  editing,
  onEditChange,
  onEditCancel,
  onEditSave,
}: {
  message: ChatMessage;
  partnerName: string;
  onFlag: () => void;
  onEdit?: () => void;
  editing: string | null;
  onEditChange: (text: string) => void;
  onEditCancel: () => void;
  onEditSave: () => void;
}) {
  const editId = useId();
  if (message.role === "partner") {
    const text = message.aside ? message.text.replace(ASIDE_PREFIX, "").trim() : message.text;
    return (
      <div className={cx("rise max-w-[34rem]", message.aside && "rounded-field bg-sunk px-5 py-4")}>
        <p className="text-sm text-ink-soft">{message.aside ? "Stepping out of the scene" : partnerName}</p>
        <p className="mt-1 whitespace-pre-wrap break-words font-display text-[1.375rem] leading-relaxed sm:text-2xl sm:leading-relaxed">
          {message.aside ? text.charAt(0).toUpperCase() + text.slice(1) : text}
        </p>
        <button
          type="button"
          onClick={onFlag}
          className="-ml-2 inline-flex min-h-9 items-center gap-1.5 rounded-full px-2 text-sm text-ink-faint transition-colors hover:bg-sunk hover:text-ink"
        >
          <Flag aria-hidden="true" className="size-3.5" />
          Report
          <span className="sr-only"> this reply</span>
        </button>
      </div>
    );
  }
  return (
    <div className="yours rise ml-auto w-fit max-w-[min(32rem,88%)] rounded-[1.25rem] px-5 py-3.5">
      <p className="text-sm text-ink-soft">You{message.edited ? ", corrected" : ""}</p>
      {editing !== null ? (
        <div>
          <label htmlFor={editId} className="sr-only">
            Correct what you said
          </label>
          <textarea
            id={editId}
            autoFocus
            rows={3}
            value={editing}
            onChange={(e) => onEditChange(e.target.value)}
            className="mt-1 w-full rounded-xl border border-line-strong bg-surface px-3 py-2 text-ink"
          />
          <div className="mt-2 flex flex-wrap gap-2">
            <Button size="sm" onClick={onEditSave} disabled={!editing.trim()}>
              Save and ask again
            </Button>
            <Button size="sm" variant="secondary" onClick={onEditCancel}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <>
          <p className="mt-0.5 whitespace-pre-wrap break-words font-display text-xl leading-relaxed">{message.text}</p>
          {onEdit ? (
            <button
              type="button"
              onClick={onEdit}
              className="-mb-1 -ml-2 inline-flex min-h-9 items-center gap-1.5 rounded-full px-2 text-left text-sm font-semibold text-sea hover:bg-surface"
            >
              <Pencil aria-hidden="true" className="size-3.5 shrink-0" />
              That’s not what I said
            </button>
          ) : null}
        </>
      )}
    </div>
  );
}

/**
 * The one big control: the fermata itself. While the turn is yours the arc is
 * held over a solid dot; while it is theirs the arc is gone and the dot hollow.
 */
function Dot({
  solid = true,
  held,
  small,
  icon,
  children,
  className,
  ...rest
}: { solid?: boolean; held?: boolean; small?: boolean; icon: ReactNode; children: ReactNode } & ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cx(
        "group flex shrink-0 flex-col items-center rounded-3xl p-1 font-display font-semibold leading-tight",
        "aria-disabled:cursor-not-allowed",
        small ? "gap-2 text-base @max-xs:flex-row @max-xs:gap-3" : "gap-2.5 text-xl @max-xs:gap-1 @max-xs:text-base",
        className,
      )}
      {...rest}
    >
      <span className={cx("relative flex justify-center", held && "w-40 pt-13 @max-xs:w-28 @max-xs:pt-9")}>
        {held ? (
          <span aria-hidden="true" className="arrive absolute inset-x-0 top-0">
            <Arc className="held w-full" />
          </span>
        ) : null}
        <span
          className={cx(
            "relative flex items-center justify-center rounded-full transition-transform duration-150 group-active:scale-95",
            small ? "size-[4.5rem] @max-xs:size-14" : "size-20 @max-xs:size-16",
            solid
              ? "bg-voice text-on-voice group-hover:bg-voice-deep group-aria-disabled:bg-surface group-aria-disabled:text-ink-faint"
              : "border-[3px] border-ink text-ink group-hover:bg-surface",
          )}
        >
          {icon}
        </span>
      </span>
      {children}
    </button>
  );
}

function SideButton({ icon, children, ...rest }: { icon: ReactNode; children: ReactNode } & ComponentProps<"button">) {
  return (
    <button
      type="button"
      className="flex min-h-14 flex-col items-center justify-center gap-1.5 rounded-2xl px-2 text-[0.9375rem] font-semibold leading-tight text-ink-soft @max-xs:px-0 @max-xs:text-sm transition-colors hover:bg-sunk hover:text-ink"
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}

function TurnPanel({
  controller,
  state: m,
  partnerName,
  voiceCapable,
  onUseScripted,
  isAi,
}: {
  controller: ConversationController;
  state: MachineState;
  partnerName: string;
  voiceCapable: boolean;
  onUseScripted: () => void;
  isAi: boolean;
}) {
  const primaryRef = useRef<HTMLButtonElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const draftId = useId();
  const hintId = useId();
  const showWords = useData((d) => d.settings.voice.liveTranscript);
  const updateVoice = useApp((s) => s.updateVoice);
  const { autoEnd } = controller.config;

  // When the main action changes, keep the keyboard on it: Space or Enter is
  // then always "the next thing", including "I'm finished".
  const focusKey = `${m.phase}:${m.paused}:${m.inputVia}:${m.ready?.awaitingTranscript}:${m.ready?.empty}`;
  useEffect(() => {
    const active = document.activeElement;
    const adrift = !active || active === document.body || active.closest("[data-turn-panel]") !== null;
    if (!adrift) return;
    if (m.phase === "user_turn_open" && m.inputVia === "text" && !m.paused) textRef.current?.focus();
    else primaryRef.current?.focus();
  }, [focusKey, m.phase, m.inputVia, m.paused]);

  const panel = (children: ReactNode) => (
    <section
      data-turn-panel
      aria-label="Your turn"
      className="@container safe-bottom sticky bottom-0 -mx-4 border-t border-line bg-ground px-4 pt-4 sm:-mx-8 sm:px-8 lg:mx-0 lg:px-0"
    >
      {children}
    </section>
  );
  const status = (text: ReactNode, detail?: ReactNode) => (
    <div className="text-center">
      <p role="status" className="font-semibold">
        {text}
      </p>
      {detail ? (
        <p id={hintId} className="text-[0.9375rem] text-ink-soft @max-xs:sr-only">
          {detail}
        </p>
      ) : null}
    </div>
  );
  const box = "w-full min-w-0 flex-1 rounded-field border border-line-strong bg-surface px-4 py-3 text-lg leading-relaxed";

  if (m.paused) {
    return panel(
      <>
        {status("Paused. The microphone is off.", "Everything you’ve said so far is still here.")}
        <div className="mt-4 flex justify-center">
          <Dot
            ref={primaryRef}
            icon={<Play aria-hidden="true" className="size-9" />}
            onClick={() => controller.dispatch({ type: "RESUME" })}
          >
            Resume
          </Dot>
        </div>
      </>,
    );
  }

  if (m.phase === "ai_responding") {
    return panel(
      <>
        {status(m.reply?.complete ? `${partnerName} is speaking.` : `${partnerName} is replying…`)}
        <div className="mt-4 flex justify-center">
          <Dot
            ref={primaryRef}
            solid={false}
            icon={<SkipForward aria-hidden="true" className="size-9" />}
            onClick={() => controller.dispatch({ type: "OPEN_TURN" })}
          >
            Skip to my turn
          </Dot>
        </div>
      </>,
    );
  }

  if (m.phase === "user_turn_ready") {
    if (m.ready?.awaitingTranscript) return panel(<div className="py-6">{status("Gathering your words…")}</div>);
    return panel(
      <>
        <p role="status" className="font-semibold">
          {m.ready?.empty
            ? "No words were picked up that time. That’s the software’s miss, not yours."
            : "Here’s what was heard. Change anything that’s wrong."}
        </p>
        <label htmlFor={draftId} className="text-[0.9375rem] text-ink-soft">
          {m.ready?.empty ? "Type what you said, or have another go." : "Your words"}
        </label>
        <div className="mt-2 flex items-stretch gap-3 @max-xs:flex-col">
          <textarea
            id={draftId}
            ref={textRef}
            rows={3}
            value={m.draft}
            onChange={(e) => controller.dispatch({ type: "DRAFT_EDIT", text: e.target.value })}
            className={box}
          />
          <Dot
            ref={primaryRef}
            small
            className="self-center"
            icon={<Check aria-hidden="true" className="size-8" strokeWidth={2.5} />}
            aria-disabled={!m.draft.trim() ? true : undefined}
            onClick={() => {
              if (m.draft.trim()) controller.dispatch({ type: "CONFIRM_SEND" });
              else textRef.current?.focus();
            }}
          >
            Send
          </Dot>
        </div>
        <Button
          variant="quiet"
          size="sm"
          className="-ml-3 mt-1"
          icon={<Mic aria-hidden="true" className="size-4" />}
          onClick={() => controller.dispatch({ type: "KEEP_TALKING" })}
        >
          {m.ready?.empty ? "Try again" : "I wasn’t finished"}
        </Button>
      </>,
    );
  }

  if (m.phase === "user_turn_open") {
    const micError =
      m.error?.kind === "mic" ? (
        <Callout tone="warn" role="status" className="mb-3">
          <p>{m.error.message}</p>
        </Callout>
      ) : null;

    if (m.inputVia === "text") {
      const ready = Boolean(m.draft.trim());
      return panel(
        <>
          {micError}
          <label htmlFor={draftId} className="block font-semibold">
            Your turn. Type what you’d like to say.
          </label>
          <p id={hintId} className="text-[0.9375rem] text-ink-soft @max-xs:sr-only">
            {partnerName} waits until you press “I’m finished”.
          </p>
          <div className="mt-2.5 flex items-stretch gap-3 @max-xs:flex-col sm:gap-5">
            <textarea
              id={draftId}
              ref={textRef}
              rows={3}
              aria-describedby={hintId}
              value={m.draft}
              onChange={(e) => controller.dispatch({ type: "DRAFT_EDIT", text: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  controller.dispatch({ type: "FINISH_TURN" });
                }
              }}
              className={box}
            />
            <Dot
              ref={primaryRef}
              small
              className="self-center"
              icon={<Check aria-hidden="true" className="size-8" strokeWidth={2.5} />}
              aria-describedby={hintId}
              aria-disabled={ready ? undefined : true}
              onClick={() => {
                if (ready) controller.dispatch({ type: "FINISH_TURN" });
                else textRef.current?.focus();
              }}
            >
              I’m finished
            </Dot>
          </div>
          <div className="mt-1 min-h-6">
            {voiceCapable ? (
              <Button
                variant="quiet"
                size="sm"
                className="-ml-3"
                icon={<Mic aria-hidden="true" className="size-4" />}
                onClick={() => controller.dispatch({ type: "SWITCH_INPUT", via: "voice" })}
              >
                Use my voice
              </Button>
            ) : (
              <p className="pt-1 text-sm text-ink-faint max-sm:hidden">Ctrl or ⌘ and Enter also finishes your turn.</p>
            )}
          </div>
        </>,
      );
    }

    const heard = Boolean(m.draft || m.interim);
    return panel(
      <>
        {micError}
        {status(
          "Your turn. Listening for as long as you need.",
          autoEnd.enabled ? turnRule(partnerName, autoEnd.seconds) : "Silence never ends your turn. Only “I’m finished” does.",
        )}
        {/* Reversed, so a long turn keeps its newest words in view. */}
        <div className="mt-3 flex max-h-40 min-h-[4.25rem] flex-col-reverse overflow-y-auto rounded-field bg-surface px-5 py-4 font-display text-xl leading-relaxed @max-xs:max-h-28 @max-xs:py-3">
          {!showWords ? (
            <p className="text-ink-faint">Your words are being heard, and stay hidden while you speak.</p>
          ) : heard ? (
            <p className="break-words">
              {m.draft}
              {m.draft && m.interim ? " " : ""}
              <span className="text-ink-faint">{m.interim}</span>
            </p>
          ) : (
            <p className="text-ink-faint">Your words will appear here as you speak.</p>
          )}
        </div>
        <div className="mt-5 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 @max-xs:mt-3 @max-xs:gap-1">
          <div className="flex justify-center">
            <SideButton
              icon={<Keyboard aria-hidden="true" className="size-6" />}
              onClick={() => controller.dispatch({ type: "SWITCH_INPUT", via: "text" })}
            >
              Type instead
            </SideButton>
          </div>
          <Dot
            ref={primaryRef}
            held
            icon={<Check aria-hidden="true" className="size-10" strokeWidth={2.5} />}
            aria-describedby={hintId}
            onClick={() => controller.dispatch({ type: "FINISH_TURN" })}
          >
            I’m finished
          </Dot>
          <div className="flex justify-center">
            <SideButton
              icon={showWords ? <EyeOff aria-hidden="true" className="size-6" /> : <Eye aria-hidden="true" className="size-6" />}
              onClick={() => updateVoice({ liveTranscript: !showWords })}
            >
              {showWords ? "Hide my words" : "Show my words"}
            </SideButton>
          </div>
        </div>
      </>,
    );
  }

  // Idle: between turns, or after something went wrong.
  if (m.error?.kind === "partner") {
    return panel(
      <Callout tone="warn" role="alert" className="mb-3" title="The partner couldn’t reply">
        <p>{m.error.message} Your words are safe.</p>
        <div className="flex flex-wrap gap-2 pt-1">
          {m.error.canRetry ? (
            <Button
              ref={primaryRef}
              size="sm"
              icon={<RotateCcw aria-hidden="true" className="size-4" />}
              onClick={() => controller.dispatch({ type: "RETRY_REPLY" })}
            >
              Try again
            </Button>
          ) : null}
          {isAi ? (
            <Button size="sm" variant="secondary" onClick={onUseScripted}>
              Carry on with the scripted partner
            </Button>
          ) : null}
        </div>
      </Callout>,
    );
  }
  return panel(
    <>
      {status(
        m.sceneClosed ? "That’s the end of this scene." : "Ready when you are.",
        m.sceneClosed ? "End whenever you like, or keep going." : undefined,
      )}
      <div className="mt-4 flex justify-center">
        <Dot
          ref={primaryRef}
          icon={voiceCapable ? <Mic aria-hidden="true" className="size-9" /> : <Pencil aria-hidden="true" className="size-8" />}
          onClick={() => controller.dispatch({ type: "OPEN_TURN" })}
        >
          Start my turn
        </Dot>
      </div>
    </>,
  );
}

/** Leaving the tab or the screen pauses everything: no microphone runs unseen. */
function usePauseWhenHidden(controller: ConversationController) {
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
function useKeepAwake(active: boolean) {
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
