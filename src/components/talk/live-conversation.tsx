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
  Speech,
  Square,
  StickyNote,
  UserRound,
  Volume2,
} from "lucide-react";
import {
  Fragment,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type ReactNode,
  type RefObject,
} from "react";
import { Arc, Mark } from "@/components/brand";
import { ReportDialog } from "@/components/report-dialog";
import { SupportPanel } from "@/components/support-panel";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Callout } from "@/components/ui/layout";
import { SUPPORT_OPTIONS, labelFor } from "@/lib/content/options";
import { partnerNames, sceneWords, type Scenario } from "@/lib/content/scenarios";
import { withoutAside } from "@/lib/conversation/aside";
import type { ConversationController } from "@/lib/conversation/controller";
import type { MachineState } from "@/lib/conversation/machine";
import { t } from "@/lib/i18n";
import { useApp, useData, useTx } from "@/lib/hooks";
import type { ChatMessage } from "@/lib/types";
import { cx } from "@/lib/util";

/** What ends a turn, said truthfully for the settings in force. */
export function turnRule(partnerName: string, autoEndSeconds: number | null): string {
  return autoEndSeconds === null
    ? t("{name} replies only after you press “I’m finished”. Silence never ends your turn.", { name: partnerName })
    : t(
        "Your turn ends when you press “I’m finished”, or after {n} seconds of silence once you’ve spoken, as you chose in Settings.",
        { n: autoEndSeconds },
      );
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
  const words = sceneWords(scenario, useTx());
  const [report, setReport] = useState<{ open: boolean; context?: string }>({ open: false });
  const [notesOpen, setNotesOpen] = useState(false);
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);
  const { start: partnerName, isName } = partnerNames(scenario);

  usePauseWhenHidden(controller);
  useKeepAwake(m.phase !== "ended" && !m.paused);

  const column = useRef<HTMLDivElement>(null);
  const newestFirst = [...m.messages].reverse();
  const turnsTaken = m.messages.filter((x) => x.role === "user").length;
  // Real support belongs right under the words that offer it, and stays there if they carry on.
  const supportUnder = newestFirst.find((x) => x.support)?.id;
  const urgent = supportUnder !== undefined && supportUnder === newestFirst[0]?.id;
  useKeepInView(column, `${turnsTaken}:${urgent}`);

  const lastUserId = newestFirst.find((x) => x.role === "user")?.id;
  const canEditLast = !m.paused && (m.phase === "idle" || (m.phase === "user_turn_open" && !m.draft && !m.interim));
  const streaming = m.phase === "ai_responding" && m.reply && !m.reply.complete ? m.reply.text : "";

  return (
    <div className="stage flex flex-1 flex-col">
      {/* Pause and End stay within reach however long the conversation gets. */}
      <header className="pinned @container sticky top-0 z-10 border-b border-line bg-ground cramped:static">
        <div className="mx-auto flex w-full max-w-[74rem] items-center justify-between gap-3 gutter py-2.5 @max-xs:flex-col @max-xs:items-stretch @max-xs:gap-0.5 @max-xs:py-1.5 short:py-1">
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-ink font-display text-lg font-semibold text-ground max-sm:hidden short:@max-2xl:hidden"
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
              <h1 className="truncate text-base leading-snug! @max-xs:sr-only sm:text-lg">{words.title}</h1>
              <p className="flex gap-2 text-sm text-ink-soft">
                <span className="truncate">{partnerName}</span>
                {/* Whether this is an AI or a script is never the part that gets cut off. */}
                {view.partner === "ai" ? (
                  <span className="shrink-0 text-ink-faint">{t("AI partner")}</span>
                ) : (
                  <span className="shrink-0 text-ink-faint">
                    <span className="sm:hidden">{t("Scripted")}</span>
                    <span className="max-sm:hidden">{t("Scripted partner")}</span>
                  </span>
                )}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 gap-1 max-sm:-mr-3 @max-xs:-ml-3 @max-xs:justify-between sm:gap-2">
            <HeaderButton
              className="lg:hidden"
              icon={<StickyNote aria-hidden="true" className="size-4" />}
              label={t("Notes")}
              onClick={() => setNotesOpen(true)}
            />
            {m.paused ? null : (
              <HeaderButton
                icon={<Pause aria-hidden="true" className="size-4" />}
                label={t("Pause")}
                onClick={() => controller.dispatch({ type: "PAUSE" })}
              />
            )}
            <HeaderButton
              icon={<Square aria-hidden="true" className="size-4" />}
              label={t("End")}
              onClick={() => controller.dispatch({ type: "STOP" })}
            />
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[74rem] flex-1 lg:gap-12 lg:px-8">
        <div ref={column} className="flex min-w-0 flex-1 flex-col gutter lg:px-0">
          {view.notice ? (
            <Callout tone="note" role="status" className="mt-4">
              <p>{view.notice}</p>
            </Callout>
          ) : null}

          <div
            role="log"
            aria-label={t("Conversation")}
            // When the partner's voice is reading replies aloud, a screen reader
            // announcing them as well would say everything twice.
            aria-live={spoken ? "off" : "polite"}
            className="flex min-h-40 flex-1 flex-col justify-end space-y-7 py-8 short:min-h-0 short:space-y-5 short:py-4"
          >
            {m.messages.length === 0 && !streaming ? (
              <p className="max-w-md self-center text-center font-display text-xl font-semibold leading-snug text-ink-soft">
                {scenario.whoStarts === "user" ? words.userOpensWith : t("{name} will speak first.", { name: partnerName })}
              </p>
            ) : null}
            {m.messages.map((message) => (
              <Fragment key={message.id}>
                <Line
                  message={message}
                  partnerName={partnerName}
                  onFlag={() => setReport({ open: true, context: message.text })}
                  onEdit={
                    canEditLast && message.id === lastUserId
                      ? () => setEditing({ id: message.id, text: message.text })
                      : undefined
                  }
                  editing={editing?.id === message.id ? editing.text : null}
                  onEditChange={(text) => setEditing((e) => (e ? { ...e, text } : e))}
                  onEditCancel={() => setEditing(null)}
                  onEditSave={() => {
                    if (editing) controller.dispatch({ type: "EDIT_LAST", text: editing.text });
                    setEditing(null);
                  }}
                />
                {message.id === supportUnder ? <SupportPanel urgent={urgent} /> : null}
              </Fragment>
            ))}
            {streaming ? (
              <div className="max-w-[34rem] short:max-w-[44rem]" aria-hidden="true">
                <p className="flex min-h-9 items-center text-sm text-ink-soft">{partnerName}</p>
                <p className="font-display text-[1.375rem] leading-relaxed sm:text-2xl sm:leading-relaxed short:text-[1.375rem] short:leading-normal">
                  {streaming}
                </p>
              </div>
            ) : null}
            {/* They moved on before the reply arrived: the support still does. */}
            {view.supportSuggested && !supportUnder && m.phase !== "ai_responding" ? <SupportPanel /> : null}
          </div>

          <TurnPanel
            controller={controller}
            state={m}
            partnerName={partnerName}
            voiceCapable={voiceCapable}
            spoken={spoken}
            onUseScripted={() => controller.useScriptedPartner(t("Carrying on with the scripted partner."))}
            isAi={view.partner === "ai"}
          />
        </div>

        {/* Wide screens: notes sit beside the conversation the whole time. */}
        <aside aria-label={t("Your notes")} className="hidden w-72 shrink-0 lg:block">
          <div className="sticky top-20 mt-8 max-h-[calc(100dvh-7rem)] overflow-y-auto rounded-card bg-surface p-6">
            <Notes scenario={scenario} journeyId={journeyId} />
          </div>
        </aside>
      </div>

      <Dialog open={notesOpen} onClose={() => setNotesOpen(false)} title={t("Your notes")}>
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
      <span className="max-sm:hidden short:@max-2xl:hidden">{icon}</span>
      {label}
    </button>
  );
}

/** What the person wanted beside them: their plan, their words, a few ideas. */
function Notes({ scenario, journeyId }: { scenario: Scenario; journeyId?: string }) {
  const tx = useTx();
  const plan = useData((d) => d.journeys.find((j) => j.id === journeyId)?.plan);
  const words = useData((d) => d.profile.personalWords);
  const { tryThis } = sceneWords(scenario, tx);
  const aim = plan?.message;
  return (
    <div className="space-y-6">
      {aim ? (
        <div>
          <h2 className="text-base">{t("What you want to get across")}</h2>
          <p className="mt-1.5 whitespace-pre-wrap break-words">{aim}</p>
        </div>
      ) : null}
      {plan?.supports.length ? (
        <div>
          <h2 className="text-base">{t("Leaning on")}</h2>
          <ul className="mt-1.5 space-y-1.5 text-ink-soft">
            {plan.supports.map((id) => (
              <li key={id}>{tx(labelFor(SUPPORT_OPTIONS, id))}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {words.length ? (
        <div>
          <h2 className="text-base">{t("Your words")}</h2>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {words.map((w) => (
              <li key={w.id} className="yours max-w-full break-words rounded-lg px-3 py-1 text-[0.9375rem] font-semibold">
                {w.text}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {tryThis.length ? (
        <div>
          <h2 className="text-base">{t("Ideas, if you want one")}</h2>
          <ul className="mt-1.5 space-y-2 text-ink-soft">
            {tryThis.map((idea) => (
              <li key={idea}>{idea}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {!aim && !words.length && !tryThis.length ? (
        <p className="text-ink-soft">{t("Words you save in Practice, and the plan from a journey, will be here beside you.")}</p>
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
    return (
      <div
        className={cx(
          // Report sits up beside the name, so what they said is the last thing above your turn.
          "rise grid max-w-[34rem] grid-cols-[minmax(0,1fr)_auto] items-center short:max-w-[44rem]",
          message.aside && "rounded-field bg-sunk px-5 py-4",
        )}
      >
        <p className="text-sm text-ink-soft">{message.aside ? t("Stepping out of the scene") : partnerName}</p>
        <p className="col-span-2 whitespace-pre-wrap break-words font-display text-[1.375rem] leading-relaxed sm:text-2xl sm:leading-relaxed short:text-[1.375rem] short:leading-normal">
          {message.aside ? withoutAside(message.text) : message.text}
        </p>
        <button
          type="button"
          onClick={onFlag}
          aria-label={t("Report this reply")}
          className="-mr-2 col-start-2 row-start-1 inline-flex min-h-9 items-center gap-1.5 rounded-full px-2 text-sm text-ink-faint transition-colors hover:bg-sunk hover:text-ink"
        >
          <Flag aria-hidden="true" className="size-3.5" />
          {t("Report")}
        </button>
      </div>
    );
  }
  if (!message.text)
    return (
      <p className="yours rise ml-auto flex w-fit items-center gap-2.5 rounded-[1.25rem] px-5 py-3.5 font-display text-xl">
        <Mark className="w-7 shrink-0" />
        {t("You said it out loud")}
      </p>
    );
  return (
    <div className="yours rise ml-auto w-fit max-w-[min(32rem,88%)] rounded-[1.25rem] px-5 py-3.5">
      <p className="text-sm text-ink-soft">{message.edited ? t("You, corrected") : t("You")}</p>
      {editing !== null ? (
        <div>
          <label htmlFor={editId} className="sr-only">
            {t("Correct what you said")}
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
              {t("Save and ask again")}
            </Button>
            <Button size="sm" variant="secondary" onClick={onEditCancel}>
              {t("Cancel")}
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
              {t("That’s not what I said")}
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
        "aria-disabled:cursor-not-allowed short:flex-row short:gap-3 short:text-lg",
        small ? "gap-2 text-base @max-xs:flex-row @max-xs:gap-3" : "gap-2.5 text-xl @max-xs:gap-1 @max-xs:text-base",
        className,
      )}
      {...rest}
    >
      <span
        className={cx(
          "relative flex justify-center",
          held && "w-40 pt-13 @max-xs:w-28 @max-xs:pt-9 short:w-28 short:pt-9 short:@max-2xl:w-auto short:@max-2xl:pt-0",
        )}
      >
        {held ? (
          <span aria-hidden="true" className="arrive absolute inset-x-0 top-0 short:@max-2xl:hidden">
            <Arc className="held w-full" />
          </span>
        ) : null}
        <span
          className={cx(
            "relative flex items-center justify-center rounded-full transition-transform duration-150 group-active:scale-95 short:size-14 short:[&_svg]:size-7",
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
      className="flex min-h-14 flex-col items-center justify-center gap-1.5 rounded-2xl px-2 text-[0.9375rem] font-semibold leading-tight text-ink-soft transition-colors hover:bg-sunk hover:text-ink @max-xs:px-0 @max-xs:text-sm short:min-h-11 short:flex-row short:whitespace-nowrap short:[&_svg]:size-5"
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
  spoken,
  onUseScripted,
  isAi,
}: {
  controller: ConversationController;
  state: MachineState;
  partnerName: string;
  voiceCapable: boolean;
  spoken: boolean;
  onUseScripted: () => void;
  isAi: boolean;
}) {
  const primaryRef = useRef<HTMLButtonElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const draftId = useId();
  const hintId = useId();
  const showWords = useData((d) => d.settings.voice.liveTranscript);
  const updateVoice = useApp((s) => s.updateVoice);
  const { autoEnd, mode } = controller.config;
  // Only while no microphone is on, or it would hear the partner and take it for them.
  const canHearAgain = spoken && m.messages.some((x) => x.role === "partner");

  // When the main action changes, keep the keyboard on it: Space or Enter is
  // then always "the next thing", including "I'm finished".
  const focusKey = `${m.phase}:${m.paused}:${m.inputVia}:${m.ready?.awaitingTranscript}:${m.ready?.empty}`;
  useEffect(() => {
    const active = document.activeElement;
    const adrift = !active || active === document.body || active.closest("[data-turn-panel]") !== null;
    if (!adrift) return;
    if (m.phase === "user_turn_open" && m.inputVia === "text" && !m.paused) textRef.current?.focus();
    // The panel is always on screen, so there is nothing to scroll to.
    else primaryRef.current?.focus({ preventScroll: true });
  }, [focusKey, m.phase, m.inputVia, m.paused]);

  const panel = (children: ReactNode) => (
    <section
      data-turn-panel
      aria-label={t("Your turn")}
      className="pinned @container safe-bottom sticky bottom-0 gutter-out gutter border-t border-line bg-ground pt-4 short:pt-2 cramped:relative lg:mx-0 lg:px-0"
    >
      {children}
    </section>
  );
  const status = (text: ReactNode, detail?: ReactNode) => (
    <div className="text-center short:text-left">
      <p role="status" className="font-semibold">
        {text}
      </p>
      {detail ? (
        <p id={hintId} className="text-[0.9375rem] text-ink-soft @max-xs:sr-only short:sr-only">
          {detail}
        </p>
      ) : null}
    </div>
  );
  /** One line of status, and the one thing to press. */
  const moment = (line: ReactNode, control: ReactNode) =>
    panel(
      <div className="short:flex short:items-center short:justify-between short:gap-6">
        {line}
        <div className="mt-4 flex justify-center short:mt-0">{control}</div>
      </div>,
    );
  const box =
    "w-full min-w-0 flex-1 rounded-field border border-line-strong bg-surface px-4 py-3 text-lg leading-relaxed short:h-21 short:py-2.5";

  if (m.paused) {
    return moment(
      status(
        voiceCapable ? t("Paused. The microphone is off.") : t("Paused."),
        t("Everything you’ve said so far is still here."),
      ),
      <Dot
        ref={primaryRef}
        icon={<Play aria-hidden="true" className="size-9" />}
        onClick={() => controller.dispatch({ type: "RESUME" })}
      >
        {t("Resume")}
      </Dot>,
    );
  }

  if (m.phase === "ai_responding") {
    return moment(
      status(m.reply?.complete ? t("{name} is speaking.", { name: partnerName }) : t("{name} is replying…", { name: partnerName })),
      <Dot
        ref={primaryRef}
        solid={false}
        icon={<SkipForward aria-hidden="true" className="size-9" />}
        onClick={() => controller.dispatch({ type: "OPEN_TURN" })}
      >
        {t("Skip to my turn")}
      </Dot>,
    );
  }

  if (m.phase === "user_turn_ready") {
    if (m.ready?.awaitingTranscript) return panel(<div className="py-6">{status(t("Gathering your words…"))}</div>);
    return panel(
      <>
        <p role="status" className="font-semibold">
          {m.ready?.empty
            ? t("No words were picked up that time. That’s the software’s miss, not yours.")
            : t("Here’s what was heard. Change anything that’s wrong.")}
        </p>
        <label htmlFor={draftId} className="text-[0.9375rem] text-ink-soft short:sr-only">
          {m.ready?.empty ? t("Type what you said, or have another go.") : t("Your words")}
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
            {t("Send")}
          </Dot>
        </div>
        <Button
          variant="quiet"
          size="sm"
          className="-ml-3 mt-1 short:absolute short:right-(--gutter-right) short:top-0 lg:short:right-0"
          icon={<Mic aria-hidden="true" className="size-4" />}
          onClick={() => controller.dispatch({ type: "KEEP_TALKING" })}
        >
          {m.ready?.empty ? t("Try again") : t("I wasn’t finished")}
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
            {t("Your turn. Type what you’d like to say.")}
          </label>
          <p id={hintId} className="text-[0.9375rem] text-ink-soft @max-xs:sr-only short:sr-only">
            {t("{name} waits until you press “I’m finished”.", { name: partnerName })}
          </p>
          <div className="mt-2.5 flex items-stretch gap-3 @max-xs:flex-col sm:gap-5 short:mt-3">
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
              {t("I’m finished")}
            </Dot>
          </div>
          <div className="mt-1 min-h-6 short:absolute short:right-(--gutter-right) short:top-0 lg:short:right-0">
            {mode !== "text" ? (
              <Button
                variant="quiet"
                size="sm"
                className="-ml-3"
                icon={<Speech aria-hidden="true" className="size-4" />}
                onClick={() => controller.dispatch({ type: "SWITCH_INPUT", via: mode })}
              >
                {mode === "voice" ? t("Use my voice") : t("Say it aloud")}
              </Button>
            ) : null}
            {canHearAgain ? (
              <Button
                variant="quiet"
                size="sm"
                className={mode === "text" ? "-ml-3" : undefined}
                icon={<Volume2 aria-hidden="true" className="size-4" />}
                onClick={() => controller.hearAgain()}
              >
                {t("Hear it again")}
              </Button>
            ) : mode === "text" ? (
              <p className="pt-1 text-sm text-ink-faint max-sm:hidden">{t("Ctrl or ⌘ and Enter also finishes your turn.")}</p>
            ) : null}
          </div>
        </>,
      );
    }

    if (m.inputVia === "aloud") {
      return panel(
        <div
          className={cx(
            "grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-2 @max-xs:gap-x-1",
            "[grid-template-areas:'status_status_status'_'type_dot_again']",
            "short:grid-cols-[minmax(0,1fr)_auto_auto_auto] short:gap-x-4 short:[grid-template-areas:'status_type_again_dot']",
          )}
        >
          <div className="[grid-area:status]">
            {status(t("Your turn. Say it out loud."), t("Nothing is listening. Take as long as you like, then press “I’m finished”."))}
          </div>
          <div className="mt-5 flex justify-center [grid-area:type] @max-xs:mt-3 short:mt-0">
            <SideButton
              icon={<Keyboard aria-hidden="true" className="size-6" />}
              onClick={() => controller.dispatch({ type: "SWITCH_INPUT", via: "text" })}
            >
              {t("Type instead")}
            </SideButton>
          </div>
          <Dot
            ref={primaryRef}
            held
            className="mt-5 [grid-area:dot] @max-xs:mt-3 short:mt-0 short:justify-self-end"
            icon={<Check aria-hidden="true" className="size-10" strokeWidth={2.5} />}
            aria-describedby={hintId}
            onClick={() => controller.dispatch({ type: "FINISH_TURN" })}
          >
            {t("I’m finished")}
          </Dot>
          <div className="mt-5 flex justify-center [grid-area:again] @max-xs:mt-3 short:mt-0">
            {canHearAgain ? (
              <SideButton icon={<Volume2 aria-hidden="true" className="size-6" />} onClick={() => controller.hearAgain()}>
                {t("Hear it again")}
              </SideButton>
            ) : null}
          </div>
        </div>,
      );
    }

    const heard = Boolean(m.draft || m.interim);
    return panel(
      <>
        {micError}
        {/* The words above the controls or, on a phone on its side, beside them. */}
        <div
          className={cx(
            "grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-2 @max-xs:gap-x-1",
            "[grid-template-areas:'status_status_status'_'words_words_words'_'type_dot_hide']",
            "short:grid-cols-[minmax(0,1fr)_auto_auto] short:[grid-template-areas:'status_type_hide'_'words_dot_dot']",
          )}
        >
          <div className="[grid-area:status]">
            {autoEnd.enabled
              ? status(t("Your turn. Listening."), turnRule(partnerName, autoEnd.seconds))
              : status(
                  <>
                    <span className="@max-xs:hidden short:@max-2xl:hidden">{t("Your turn. Listening for as long as you need.")}</span>
                    <span className="hidden @max-xs:inline short:@max-2xl:inline">{t("Your turn. Listening.")}</span>
                  </>,
                  t("Silence never ends your turn. Only “I’m finished” does."),
                )}
          </div>
          <div className="mt-3 rounded-field bg-surface font-display text-xl leading-relaxed [grid-area:words] short:mt-1 short:text-lg short:leading-relaxed">
            {/* Reversed, so a long turn keeps its newest words in view, and the oldest fade out at the top. */}
            <div className="flex max-h-40 min-h-[4.25rem] flex-col-reverse overflow-y-auto px-5 py-4 [mask-image:linear-gradient(transparent,#000_1rem)] @max-xs:max-h-22 @max-xs:py-3 short:max-h-20 short:min-h-0 short:py-2.5 short:@max-2xl:max-h-18">
              {!showWords ? (
                <p className="text-ink-faint">{t("Your words are being heard, and stay hidden while you speak.")}</p>
              ) : heard ? (
                <p className="break-words">
                  {m.draft}
                  {m.draft && m.interim ? " " : ""}
                  <span className="text-ink-faint">{m.interim}</span>
                </p>
              ) : (
                <p className="text-ink-faint">{t("Your words will appear here.")}</p>
              )}
            </div>
          </div>
          <div className="mt-5 flex justify-center [grid-area:type] @max-xs:mt-3 short:mt-0">
            <SideButton
              icon={<Keyboard aria-hidden="true" className="size-6" />}
              onClick={() => controller.dispatch({ type: "SWITCH_INPUT", via: "text" })}
            >
              {t("Type instead")}
            </SideButton>
          </div>
          <Dot
            ref={primaryRef}
            held
            className="mt-5 [grid-area:dot] @max-xs:mt-3 short:mt-0 short:justify-self-end"
            icon={<Check aria-hidden="true" className="size-10" strokeWidth={2.5} />}
            aria-describedby={hintId}
            onClick={() => controller.dispatch({ type: "FINISH_TURN" })}
          >
            {t("I’m finished")}
          </Dot>
          <div className="mt-5 flex justify-center [grid-area:hide] @max-xs:mt-3 short:mt-0">
            <SideButton
              icon={showWords ? <EyeOff aria-hidden="true" className="size-6" /> : <Eye aria-hidden="true" className="size-6" />}
              onClick={() => updateVoice({ liveTranscript: !showWords })}
            >
              {showWords ? t("Hide my words") : t("Show my words")}
            </SideButton>
          </div>
        </div>
      </>,
    );
  }

  // Idle: between turns, or after something went wrong.
  if (m.error?.kind === "partner") {
    return panel(
      <Callout tone="warn" role="alert" className="mb-3" title={t("The partner couldn’t reply")}>
        <p>
          {m.error.message} {t("Your words are safe.")}
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          {m.error.canRetry ? (
            <Button
              ref={primaryRef}
              size="sm"
              icon={<RotateCcw aria-hidden="true" className="size-4" />}
              onClick={() => controller.dispatch({ type: "RETRY_REPLY" })}
            >
              {t("Try again")}
            </Button>
          ) : null}
          {isAi ? (
            <Button size="sm" variant="secondary" onClick={onUseScripted}>
              {t("Carry on with the scripted partner")}
            </Button>
          ) : null}
        </div>
      </Callout>,
    );
  }
  return moment(
    status(
      m.sceneClosed ? t("That’s the end of this scene.") : t("Ready when you are."),
      m.sceneClosed ? t("End whenever you like, or keep going.") : undefined,
    ),
    <Dot
      ref={primaryRef}
      icon={voiceCapable ? <Mic aria-hidden="true" className="size-9" /> : <Pencil aria-hidden="true" className="size-8" />}
      onClick={() => controller.dispatch({ type: "OPEN_TURN" })}
    >
      {t("Start my turn")}
    </Dot>,
  );
}

/**
 * Keep what matters just above the turn panel: the newest words or, when someone
 * may be in danger, the number to call.
 *
 * The panel changes height as a turn opens, pauses and fills with words, so
 * this follows the size of the page and not only what is on it. Someone who has
 * scrolled away to read is left where they are until `bringBack` changes.
 */
function useKeepInView(column: RefObject<HTMLElement | null>, bringBack: string) {
  const place = useRef<Place>({ following: true, theirOwn: false, y: 0, height: 0 });

  useEffect(() => {
    const el = column.current;
    const panel = el?.querySelector<HTMLElement>("[data-turn-panel]");
    if (!el || !panel) return;
    const onScroll = () => {
      const now = place.current;
      const { y, height } = now;
      noteWhere(now);
      // Our own move, or the browser holding its place while the page changed size. Not theirs.
      if (Math.abs(now.y - y) < 2 || now.height !== height) return;
      now.theirOwn = true;
      now.following = now.height - window.innerHeight - now.y < 40;
    };
    const observer = new ResizeObserver(() => {
      // Nothing the keyboard lands on, or we bring into view, ends up behind the panel.
      el.style.setProperty("--clear-bottom", `${panel.offsetHeight + 8}px`);
      if (place.current.following) settle(el, place.current);
    });
    observer.observe(el);
    observer.observe(panel);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [column]);

  useEffect(() => {
    place.current.following = true;
    place.current.theirOwn = false;
    settle(column.current, place.current);
  }, [column, bringBack]);
}

interface Place {
  /** Still being kept up to date as the page changes. */
  following: boolean;
  /** Scrolled there by the person, not by us. */
  theirOwn: boolean;
  y: number;
  height: number;
}

function noteWhere(place: Place) {
  place.y = window.scrollY;
  place.height = document.documentElement.scrollHeight;
}

function settle(column: HTMLElement | null, place: Place) {
  const urgent = place.theirOwn ? null : column?.querySelector("[data-urgent]");
  if (urgent) urgent.scrollIntoView({ block: "end" });
  else window.scrollTo({ top: document.documentElement.scrollHeight });
  noteWhere(place);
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
