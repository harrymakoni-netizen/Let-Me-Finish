"use client";

import Link from "next/link";
import { Volume2 } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CONSENTS, consentsFor, hasConsent } from "@/lib/consent";
import { buildExport, parseImport } from "@/lib/data";
import { useApp, useConsent, useData, useTx } from "@/lib/hooks";
import { count, currentLanguage, msg, t } from "@/lib/i18n";
import { ACCENT_NAMES, ACCENTS_FOR, type Accent } from "@/lib/speech/accents";
import { SAMPLES, SAMPLE_VOICES } from "@/lib/speech/samples";
import { loadVoices, voicesFor, type Speaker } from "@/lib/speech/speaker";
import { chosenAccent, createSpeaker } from "@/lib/speech/voice";
import type { AppData, ListenerManner } from "@/lib/types";
import { formatDay } from "@/lib/util";
import { AgeSection } from "../age";
import { ConsentDetails } from "../consent-card";
import { LanguageSelect, rich } from "../language";
import { GoalsField, LengthField, ModeField, NameField, RegionField, SituationsField, TermField } from "../profile-fields";
import { Button } from "../ui/button";
import { Dialog } from "../ui/dialog";
import { Segmented, Select, Toggle } from "../ui/form";
import { PageHeader } from "../ui/layout";

const SECTIONS = [
  { id: "you", label: msg("You") },
  { id: "voices", label: msg("Language and voices") },
  { id: "display", label: msg("Display") },
  { id: "conversation", label: msg("Conversation") },
  { id: "partner", label: msg("Partner") },
  { id: "privacy", label: msg("Privacy") },
  { id: "data", label: msg("Your data") },
];

export function SettingsScreen() {
  // The AI partner is only for adults, and these are its settings.
  const adult = useData((d) => d.profile.ageGroup === "adult");
  const sections = SECTIONS.filter((s) => adult || s.id !== "partner");
  return (
    <div>
      <PageHeader title={t("Settings")} lead={t("Changes are saved as you make them.")} />
      <div className="lg:grid lg:grid-cols-[10rem_minmax(0,1fr)] lg:gap-12">
        <nav aria-label={t("Settings sections")} className="mb-6 lg:mb-0">
          <ul className="flex flex-wrap gap-x-5 lg:sticky lg:top-28 lg:flex-col">
            {sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="inline-flex min-h-11 items-center font-semibold text-ink-soft hover:text-sea">
                  {t(s.label)}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="space-y-4">
          <You />
          <Voices />
          <Display />
          <ConversationSettings />
          {adult ? <PartnerSettings /> : null}
          <Privacy />
          <YourData />
          <p className="px-1 pt-4 text-[0.9375rem] text-ink-soft">
            {t("Let Me Finish isn’t a medical service and hasn’t been clinically validated.")}{" "}
            <Link href="/privacy" className="font-semibold text-sea underline underline-offset-4">
              {t("How your data is handled")}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 rounded-card bg-surface p-5 sm:p-8">
      <h2 id={`${id}-title`} className="mb-5 text-2xl">
        {title}
      </h2>
      {children}
    </section>
  );
}

function You() {
  return (
    <Section id="you" title={t("You")}>
      <div className="space-y-8">
        <div className="grid grid-cols-1 items-end gap-6 md:grid-cols-2">
          <NameField />
          <RegionField />
        </div>
        <TermField />
        <ModeField />
        <LengthField />
        <SituationsField />
        <GoalsField />
        <AgeSection />
      </div>
    </Section>
  );
}

export function Display() {
  const settings = useData((d) => d.settings);
  const update = useApp((s) => s.updateSettings);
  return (
    <Section id="display" title={t("Display")}>
      <div className="space-y-6">
        <Segmented
          legend={t("Theme")}
          options={[
            { id: "system", label: t("Match my device") },
            { id: "light", label: t("Light") },
            { id: "dark", label: t("Dark") },
          ]}
          value={settings.theme}
          onChange={(theme) => update({ theme })}
        />
        <Segmented
          legend={t("Text size")}
          options={[
            { id: "1", label: t("Normal") },
            { id: "1.125", label: t("Large") },
            { id: "1.25", label: t("Larger") },
            { id: "1.5", label: t("Largest") },
          ]}
          value={String(settings.fontScale)}
          onChange={(v) => update({ fontScale: Number(v) as typeof settings.fontScale })}
        />
        <div className="divide-y divide-line">
          <Toggle label={t("Reduce motion")} checked={settings.motion === "reduce"} onChange={(c) => update({ motion: c ? "reduce" : "system" })} />
          <Toggle label={t("Higher contrast")} checked={settings.contrast === "more"} onChange={(c) => update({ contrast: c ? "more" : "system" })} />
        </div>
      </div>
    </Section>
  );
}

function ConversationSettings() {
  const voice = useData((d) => d.settings.voice);
  const update = useApp((s) => s.updateVoice);
  return (
    <Section id="conversation" title={t("Conversation")}>
      <div className="divide-y divide-line">
        <Toggle
          label={t("Open my turn when the partner finishes")}
          detail={t("Off means you press a button when you’re ready to begin.")}
          checked={voice.autoListen}
          onChange={(autoListen) => update({ autoListen })}
        />
        <Toggle label={t("Show my words as I speak")} checked={voice.liveTranscript} onChange={(liveTranscript) => update({ liveTranscript })} />
        <Toggle
          label={t("Check my words before sending")}
          detail={t("Read and correct what was heard before the partner replies.")}
          checked={voice.reviewBeforeSend}
          onChange={(reviewBeforeSend) => update({ reviewBeforeSend })}
        />
        <Toggle label={t("Ringing sound for phone scenes")} checked={voice.sounds} onChange={(sounds) => update({ sounds })} />
        <div>
          <Toggle
            label={t("End my turn automatically after silence")}
            detail={t("Off unless you want it. Silence normally never ends your turn, and even with this on it waits until you’ve said something.")}
            checked={voice.autoEnd.enabled}
            onChange={(enabled) => update({ autoEnd: { ...voice.autoEnd, enabled } })}
          />
          {voice.autoEnd.enabled ? (
            <label className="block pb-3">
              {rich("Wait for <b>{n} seconds</b> of silence", { b: (s) => <strong>{s}</strong> }, { n: voice.autoEnd.seconds })}
              <input
                type="range"
                min={4}
                max={20}
                value={voice.autoEnd.seconds}
                onChange={(e) => update({ autoEnd: { enabled: true, seconds: Number(e.target.value) } })}
              />
            </label>
          ) : null}
        </div>
      </div>
    </Section>
  );
}

/** Samples stop when you leave, and never talk over each other. */
function useSample() {
  const playing = useRef<Speaker | null>(null);
  const stop = () => {
    playing.current?.cancel();
    playing.current = null;
  };
  useEffect(() => stop, []);
  return (role: (typeof SAMPLE_VOICES)[number]["role"]) => {
    stop();
    const speaker = createSpeaker(() => role);
    playing.current = speaker;
    speaker?.unlock();
    speaker?.speak(SAMPLES[currentLanguage()]);
  };
}

/** `children` are any more switches that belong with the voices. */
export function Voices({ children }: { children?: ReactNode }) {
  const voice = useData((d) => d.settings.voice);
  const update = useApp((s) => s.updateVoice);
  const usesAi = useConsent("ai");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[] | null>(null);
  const play = useSample();
  const lang = currentLanguage();
  const accents = ACCENTS_FOR[lang];
  // Lines nobody could record in advance, like the AI partner's, use the device's own voice.
  const needsDevice = !voice.natural || usesAi;

  useEffect(() => {
    let cancelled = false;
    void loadVoices().then((v) => {
      if (!cancelled) setVoices(voicesFor(v, lang));
    });
    return () => {
      cancelled = true;
    };
  }, [lang]);

  return (
    <Section id="voices" title={t("Language and voices")}>
      <LanguageSelect className="max-w-md" />
      <div className="mt-6 divide-y divide-line">
        <Toggle label={t("Speak replies aloud")} checked={voice.speakReplies} onChange={(speakReplies) => update({ speakReplies })} />
        {voice.speakReplies ? (
          <Toggle
            label={t("Natural voices")}
            detail={t("Lifelike voices for everyone you talk to in a scripted scene. They’re made by a computer and come with the app. Off means your device’s own voice.")}
            checked={voice.natural}
            onChange={(natural) => update({ natural })}
          />
        ) : null}
        {children}
      </div>
      {voice.speakReplies ? (
        <div className="mt-4 space-y-6 rounded-field bg-ground p-5">
          {voice.natural && accents.length > 1 ? (
            <Segmented<Accent>
              legend={t("Accent")}
              options={accents.map((id) => ({ id, label: t(ACCENT_NAMES[id] ?? id) }))}
              value={chosenAccent()}
              onChange={(accent) => update({ accent })}
            />
          ) : null}
          {needsDevice && voices !== null ? (
            voices.length ? (
              <Select
                label={voice.natural ? t("The AI partner’s voice") : t("Their voice")}
                hint={
                  voice.natural
                    ? t("The AI partner says something new each time, so your device reads it out.")
                    : undefined
                }
                value={voice.voiceURI ?? ""}
                onChange={(e) => update({ voiceURI: e.target.value || null })}
              >
                <option value="">{t("Choose for me")}</option>
                {voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.localService
                      ? `${v.name} (${v.lang})`
                      : t("{name}, needs a connection", { name: `${v.name} (${v.lang})` })}
                  </option>
                ))}
              </Select>
            ) : (
              <p className="text-[0.9375rem] text-ink-soft">
                {voice.natural
                  ? t("This device has no voice for your language, so the AI partner’s replies are shown as text.")
                  : t("This device has no voice for your language, so replies are shown as text.")}
              </p>
            )
          ) : null}
          <label className="block font-semibold">
            {t("Speaking speed")}
            <input
              type="range"
              min={0.6}
              max={1.3}
              step={0.05}
              value={voice.rate}
              aria-valuetext={t("{n}% of normal", { n: Math.round(voice.rate * 100) })}
              onChange={(e) => update({ rate: Number(e.target.value) })}
            />
            <span aria-hidden="true" className="flex justify-between text-sm font-normal text-ink-soft">
              <span>{t("Slower")}</span>
              <span>{t("Faster")}</span>
            </span>
          </label>
          <div className="flex flex-wrap gap-2">
            {voice.natural ? (
              SAMPLE_VOICES.map((v) => (
                <Button
                  key={v.role}
                  variant="secondary"
                  size="sm"
                  icon={<Volume2 aria-hidden="true" className="size-4" />}
                  onClick={() => play(v.role)}
                >
                  {t("Hear {name}", { name: t(v.name) })}
                </Button>
              ))
            ) : voices?.length ? (
              <Button
                variant="secondary"
                size="sm"
                icon={<Volume2 aria-hidden="true" className="size-4" />}
                onClick={() => play("woman")}
              >
                {t("Hear it")}
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
    </Section>
  );
}

function PartnerSettings() {
  const partner = useData((d) => d.settings.partner);
  const updatePartner = useApp((s) => s.updatePartner);
  return (
    <Section id="partner" title={t("Partner")}>
      <div className="space-y-6">
        <Segmented<ListenerManner>
          legend={t("How they come across")}
          options={[
            { id: "warm", label: t("Warm") },
            { id: "neutral", label: t("Neutral") },
            { id: "brisk", label: t("Brisk") },
          ]}
          value={partner.manner}
          onChange={(manner) => updatePartner({ manner })}
        />
        <Segmented
          legend={t("How much they say (AI partner)")}
          options={[
            { id: "short", label: t("A sentence or two") },
            { id: "medium", label: t("A little more") },
          ]}
          value={partner.replyLength}
          onChange={(replyLength) => updatePartner({ replyLength })}
        />
        <Toggle
          label={t("Scripted partner only")}
          detail={t("Nothing is ever sent to an AI service.")}
          checked={partner.scriptedOnly}
          onChange={(scriptedOnly) => updatePartner({ scriptedOnly })}
        />
      </div>
    </Section>
  );
}

function Privacy() {
  const tx = useTx();
  const consents = useData((d) => d.consents);
  const age = useData((d) => d.profile.ageGroup);
  const retention = useData((d) => d.settings.retention);
  const setConsent = useApp((s) => s.setConsent);
  const update = useApp((s) => s.updateRetention);
  const saved = useData((d) => d.roleplays.filter((r) => r.transcript).length);
  const deleteTranscripts = useApp((s) => s.deleteTranscripts);
  return (
    <Section id="privacy" title={t("Privacy")}>
      <div className="divide-y divide-line">
        {consentsFor(age).filter((p) => p !== "core").map((p) => (
          <div key={p} className="py-1 first:pt-0">
            <Toggle
              label={t(CONSENTS[p].title)}
              detail={tx(CONSENTS[p].summary)}
              checked={hasConsent(consents, p)}
              onChange={(c) => setConsent(p, c)}
            />
            <ConsentDetails purpose={p} />
          </div>
        ))}
      </div>
      <div className="mt-8 space-y-6">
        <Segmented
          legend={t("Delete saved conversation text after")}
          options={[
            { id: "7", label: t("7 days") },
            { id: "30", label: t("30 days") },
            { id: "90", label: t("90 days") },
            { id: "0", label: t("Never") },
          ]}
          value={String(retention.transcriptDays)}
          onChange={(v) => update({ transcriptDays: Number(v) as typeof retention.transcriptDays })}
        />
        <Segmented
          legend={t("Delete history and reflections after")}
          options={[
            { id: "90", label: t("90 days") },
            { id: "365", label: t("1 year") },
            { id: "0", label: t("Never") },
          ]}
          value={String(retention.historyDays)}
          onChange={(v) => update({ historyDays: Number(v) as typeof retention.historyDays })}
        />
        {saved ? (
          <Button variant="secondary" onClick={deleteTranscripts}>
            {count(saved, "Delete the {n} saved transcript now", "Delete all {n} saved transcripts now")}
          </Button>
        ) : (
          <p className="text-[0.9375rem] text-ink-soft">{t("No conversation text is saved at the moment.")}</p>
        )}
      </div>
    </Section>
  );
}

export function YourData() {
  const data = useData((d) => d);
  const logAudit = useApp((s) => s.logAudit);
  const importData = useApp((s) => s.importData);
  const deleteEverything = useApp((s) => s.deleteEverything);
  const [confirm, setConfirm] = useState(false);
  const [incoming, setIncoming] = useState<AppData | null>(null);
  const [notice, setNotice] = useState("");
  const file = useRef<HTMLInputElement>(null);

  const exportAll = () => {
    const blob = new Blob([JSON.stringify(buildExport(data), null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `let-me-finish-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    logAudit("data.exported");
    setNotice(t("Your data was downloaded as a file."));
  };

  return (
    <Section id="data" title={t("Your data")}>
      <p className="max-w-prose text-ink-soft">
        {t("It all lives in this browser. Take a copy with you, bring one in from another device, or remove every trace.")}
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Button variant="secondary" onClick={exportAll}>
          {t("Export everything")}
        </Button>
        <Button variant="secondary" onClick={() => file.current?.click()}>
          {t("Import an export")}
        </Button>
        <Button variant="danger" onClick={() => setConfirm(true)}>
          {t("Delete everything")}
        </Button>
      </div>
      <input
        ref={file}
        type="file"
        accept="application/json,.json"
        className="hidden"
        aria-label={t("Choose an export file")}
        onChange={async (e) => {
          const chosen = e.target.files?.[0];
          e.target.value = "";
          if (!chosen) return;
          try {
            setIncoming(parseImport(await chosen.text()));
            setNotice("");
          } catch (err) {
            setNotice((err as Error).message);
          }
        }}
      />
      <p role="status" className="mt-4 font-semibold empty:hidden">
        {notice}
      </p>

      <Dialog
        open={incoming !== null}
        onClose={() => setIncoming(null)}
        title={t("Replace what’s here?")}
        footer={
          <>
            <Button variant="secondary" onClick={() => setIncoming(null)}>
              {t("Keep what’s here")}
            </Button>
            <Button
              onClick={() => {
                if (incoming) importData(incoming);
                setIncoming(null);
                setNotice(t("Imported."));
              }}
            >
              {t("Replace it")}
            </Button>
          </>
        }
      >
        {incoming ? (
          <p>
            {t(
              "The file was started on {date}. It holds {conversations}, {journeys} and {checkins}. Importing it replaces everything on this device. Export first if you want to keep a copy.",
              {
                date: formatDay(incoming.createdAt),
                conversations: count(incoming.roleplays.length, "{n} conversation", "{n} conversations"),
                journeys: count(incoming.journeys.length, "{n} journey", "{n} journeys"),
                checkins: count(incoming.checkIns.length, "{n} check-in", "{n} check-ins"),
              },
            )}
          </p>
        ) : null}
      </Dialog>

      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title={t("Delete everything?")}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(false)}>
              {t("Keep my data")}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                deleteEverything();
                // A full reload on purpose: it clears every trace of state held in memory.
                // eslint-disable-next-line @next/next/no-location-assign-relative-destination
                window.location.href = "/";
              }}
            >
              {t("Delete it all")}
            </Button>
          </>
        }
      >
        <p>
          {t("This removes your profile, goals, history, reflections and consents from this device. It can’t be undone. Export first if you want a copy.")}
        </p>
      </Dialog>
    </Section>
  );
}
