"use client";

import Link from "next/link";
import { Volume2 } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CONSENTS, CONSENT_ORDER, hasConsent } from "@/lib/consent";
import { buildExport, parseImport } from "@/lib/data";
import { useApp, useData, useTx } from "@/lib/hooks";
import { englishVoices, loadVoices, pickVoice, speechSynthesisAvailable } from "@/lib/speech/speaker";
import type { AppData, ListenerManner } from "@/lib/types";
import { formatDay } from "@/lib/util";
import { ConsentDetails } from "../consent-card";
import { GoalsField, LengthField, ModeField, NameField, RegionField, SituationsField, TermField } from "../profile-fields";
import { Button } from "../ui/button";
import { Dialog } from "../ui/dialog";
import { Segmented, Select, Toggle } from "../ui/form";
import { PageHeader } from "../ui/layout";

const SECTIONS = [
  { id: "you", label: "You" },
  { id: "display", label: "Display" },
  { id: "conversation", label: "Conversation" },
  { id: "partner", label: "Partner" },
  { id: "privacy", label: "Privacy" },
  { id: "data", label: "Your data" },
];

export function SettingsScreen() {
  return (
    <div>
      <PageHeader title="Settings" lead="Changes are saved as you make them." />
      <div className="lg:grid lg:grid-cols-[10rem_minmax(0,1fr)] lg:gap-12">
        <nav aria-label="Settings sections" className="mb-6 lg:mb-0">
          <ul className="flex flex-wrap gap-x-5 lg:sticky lg:top-10 lg:flex-col">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="inline-flex min-h-11 items-center font-semibold text-ink-soft hover:text-iris">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="space-y-4">
          <You />
          <Display />
          <ConversationSettings />
          <PartnerSettings />
          <Privacy />
          <YourData />
          <p className="px-1 pt-4 text-[0.9375rem] text-ink-soft">
            Let Me Finish isn’t a medical service and hasn’t been clinically validated.{" "}
            <Link href="/privacy" className="font-semibold text-iris underline underline-offset-4">
              How your data is handled
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-20 rounded-card bg-surface p-5 sm:p-8">
      <h2 id={`${id}-title`} className="mb-5 text-2xl">
        {title}
      </h2>
      {children}
    </section>
  );
}

function You() {
  return (
    <Section id="you" title="You">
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
      </div>
    </Section>
  );
}

function Display() {
  const settings = useData((d) => d.settings);
  const update = useApp((s) => s.updateSettings);
  return (
    <Section id="display" title="Display">
      <div className="space-y-6">
        <Segmented
          legend="Theme"
          options={[
            { id: "system", label: "Match my device" },
            { id: "light", label: "Light" },
            { id: "dark", label: "Dark" },
          ]}
          value={settings.theme}
          onChange={(theme) => update({ theme })}
        />
        <Segmented
          legend="Text size"
          options={[
            { id: "1", label: "Normal" },
            { id: "1.125", label: "Large" },
            { id: "1.25", label: "Larger" },
            { id: "1.5", label: "Largest" },
          ]}
          value={String(settings.fontScale)}
          onChange={(v) => update({ fontScale: Number(v) as typeof settings.fontScale })}
        />
        <div className="divide-y divide-line">
          <Toggle label="Reduce motion" checked={settings.motion === "reduce"} onChange={(c) => update({ motion: c ? "reduce" : "system" })} />
          <Toggle label="Higher contrast" checked={settings.contrast === "more"} onChange={(c) => update({ contrast: c ? "more" : "system" })} />
        </div>
      </div>
    </Section>
  );
}

function ConversationSettings() {
  const voice = useData((d) => d.settings.voice);
  const update = useApp((s) => s.updateVoice);
  return (
    <Section id="conversation" title="Conversation">
      <div className="divide-y divide-line">
        <Toggle
          label="Open my turn when the partner finishes"
          detail="Off means you press a button when you’re ready to begin."
          checked={voice.autoListen}
          onChange={(autoListen) => update({ autoListen })}
        />
        <Toggle label="Show my words as I speak" checked={voice.liveTranscript} onChange={(liveTranscript) => update({ liveTranscript })} />
        <Toggle
          label="Check my words before sending"
          detail="Read and correct what was heard before the partner replies."
          checked={voice.reviewBeforeSend}
          onChange={(reviewBeforeSend) => update({ reviewBeforeSend })}
        />
        <Toggle label="Ringing sound for phone scenes" checked={voice.sounds} onChange={(sounds) => update({ sounds })} />
        <div>
          <Toggle
            label="End my turn automatically after silence"
            detail="Off unless you want it. Silence normally never ends your turn, and even with this on it waits until you’ve said something."
            checked={voice.autoEnd.enabled}
            onChange={(enabled) => update({ autoEnd: { ...voice.autoEnd, enabled } })}
          />
          {voice.autoEnd.enabled ? (
            <label className="block pb-3">
              Wait for <strong>{voice.autoEnd.seconds} seconds</strong> of silence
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

function PartnerSettings() {
  const voice = useData((d) => d.settings.voice);
  const partner = useData((d) => d.settings.partner);
  const updateVoice = useApp((s) => s.updateVoice);
  const updatePartner = useApp((s) => s.updatePartner);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    void loadVoices().then((v) => {
      if (!cancelled) setVoices(englishVoices(v));
    });
    return () => {
      cancelled = true;
      if (speechSynthesisAvailable()) window.speechSynthesis.cancel();
    };
  }, []);

  const preview = () => {
    window.speechSynthesis.cancel();
    const line = new SpeechSynthesisUtterance("Hi there. What can I get for you?");
    const chosen = pickVoice(voices ?? [], { voiceURI: voice.voiceURI, rate: voice.rate, lang: navigator.language });
    if (chosen) {
      line.voice = chosen;
      line.lang = chosen.lang;
    }
    line.rate = voice.rate;
    window.speechSynthesis.speak(line);
  };

  return (
    <Section id="partner" title="Partner">
      <div className="space-y-6">
        <Segmented<ListenerManner>
          legend="How they come across"
          options={[
            { id: "warm", label: "Warm" },
            { id: "neutral", label: "Neutral" },
            { id: "brisk", label: "Brisk" },
          ]}
          value={partner.manner}
          onChange={(manner) => updatePartner({ manner })}
        />
        <Segmented
          legend="How much they say (AI partner)"
          options={[
            { id: "short", label: "A sentence or two" },
            { id: "medium", label: "A little more" },
          ]}
          value={partner.replyLength}
          onChange={(replyLength) => updatePartner({ replyLength })}
        />
        <div className="divide-y divide-line">
          <Toggle label="Speak replies aloud" checked={voice.speakReplies} onChange={(speakReplies) => updateVoice({ speakReplies })} />
          <Toggle
            label="Scripted partner only"
            detail="Nothing is ever sent to an AI service."
            checked={partner.scriptedOnly}
            onChange={(scriptedOnly) => updatePartner({ scriptedOnly })}
          />
        </div>
        {voice.speakReplies && voices !== null ? (
          voices.length ? (
            <div className="space-y-5 rounded-field bg-ground p-5">
              <Select label="Their voice" value={voice.voiceURI ?? ""} onChange={(e) => updateVoice({ voiceURI: e.target.value || null })}>
                <option value="">Choose for me</option>
                {voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang}){v.localService ? "" : ", needs a connection"}
                  </option>
                ))}
              </Select>
              <label className="block font-semibold">
                Speaking speed
                <input
                  type="range"
                  min={0.6}
                  max={1.3}
                  step={0.05}
                  value={voice.rate}
                  aria-valuetext={`${Math.round(voice.rate * 100)}% of normal`}
                  onChange={(e) => updateVoice({ rate: Number(e.target.value) })}
                />
                <span aria-hidden="true" className="flex justify-between text-sm font-normal text-ink-soft">
                  <span>Slower</span>
                  <span>Faster</span>
                </span>
              </label>
              <Button variant="secondary" size="sm" icon={<Volume2 aria-hidden="true" className="size-4" />} onClick={preview}>
                Hear it
              </Button>
            </div>
          ) : (
            <p className="text-[0.9375rem] text-ink-soft">This browser has no English voice installed, so replies are shown as text.</p>
          )
        ) : null}
      </div>
    </Section>
  );
}

function Privacy() {
  const tx = useTx();
  const consents = useData((d) => d.consents);
  const retention = useData((d) => d.settings.retention);
  const setConsent = useApp((s) => s.setConsent);
  const update = useApp((s) => s.updateRetention);
  const saved = useData((d) => d.roleplays.filter((r) => r.transcript).length);
  const deleteTranscripts = useApp((s) => s.deleteTranscripts);
  return (
    <Section id="privacy" title="Privacy">
      <div className="divide-y divide-line">
        {CONSENT_ORDER.filter((p) => p !== "core").map((p) => (
          <div key={p} className="py-1 first:pt-0">
            <Toggle
              label={CONSENTS[p].title}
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
          legend="Delete saved conversation text after"
          options={[
            { id: "7", label: "7 days" },
            { id: "30", label: "30 days" },
            { id: "90", label: "90 days" },
            { id: "0", label: "Never" },
          ]}
          value={String(retention.transcriptDays)}
          onChange={(v) => update({ transcriptDays: Number(v) as typeof retention.transcriptDays })}
        />
        <Segmented
          legend="Delete history and reflections after"
          options={[
            { id: "90", label: "90 days" },
            { id: "365", label: "1 year" },
            { id: "0", label: "Never" },
          ]}
          value={String(retention.historyDays)}
          onChange={(v) => update({ historyDays: Number(v) as typeof retention.historyDays })}
        />
        {saved ? (
          <Button variant="secondary" onClick={deleteTranscripts}>
            {saved === 1 ? "Delete the 1 saved transcript now" : `Delete all ${saved} saved transcripts now`}
          </Button>
        ) : (
          <p className="text-[0.9375rem] text-ink-soft">No conversation text is saved at the moment.</p>
        )}
      </div>
    </Section>
  );
}

function YourData() {
  const data = useData((d) => d);
  const logAudit = useApp((s) => s.logAudit);
  const importData = useApp((s) => s.importData);
  const deleteEverything = useApp((s) => s.deleteEverything);
  const [confirm, setConfirm] = useState(false);
  const [incoming, setIncoming] = useState<AppData | null>(null);
  const [msg, setMsg] = useState("");
  const file = useRef<HTMLInputElement>(null);

  const exportAll = () => {
    const blob = new Blob([JSON.stringify(buildExport(data), null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `let-me-finish-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    logAudit("data.exported");
    setMsg("Your data was downloaded as a file.");
  };

  return (
    <Section id="data" title="Your data">
      <p className="max-w-prose text-ink-soft">
        It all lives in this browser. Take a copy with you, bring one in from another device, or remove every trace.
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Button variant="secondary" onClick={exportAll}>
          Export everything
        </Button>
        <Button variant="secondary" onClick={() => file.current?.click()}>
          Import an export
        </Button>
        <Button variant="danger" onClick={() => setConfirm(true)}>
          Delete everything
        </Button>
      </div>
      <input
        ref={file}
        type="file"
        accept="application/json,.json"
        className="hidden"
        aria-label="Choose an export file"
        onChange={async (e) => {
          const chosen = e.target.files?.[0];
          e.target.value = "";
          if (!chosen) return;
          try {
            setIncoming(parseImport(await chosen.text()));
            setMsg("");
          } catch (err) {
            setMsg((err as Error).message);
          }
        }}
      />
      <p role="status" className="mt-4 font-semibold empty:hidden">
        {msg}
      </p>

      <Dialog
        open={incoming !== null}
        onClose={() => setIncoming(null)}
        title="Replace what’s here?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIncoming(null)}>
              Keep what’s here
            </Button>
            <Button
              onClick={() => {
                if (incoming) importData(incoming);
                setIncoming(null);
                setMsg("Imported.");
              }}
            >
              Replace it
            </Button>
          </>
        }
      >
        {incoming ? (
          <p>
            The file was started on {formatDay(incoming.createdAt)} and holds {incoming.roleplays.length} conversations,{" "}
            {incoming.journeys.length} journeys and {incoming.checkIns.length} check-ins. Importing it replaces everything on
            this device. Export first if you want to keep a copy.
          </p>
        ) : null}
      </Dialog>

      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Delete everything?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(false)}>
              Keep my data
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
              Delete it all
            </Button>
          </>
        }
      >
        <p>
          This removes your profile, goals, history, reflections and consents from this device. It can’t be undone. Export
          first if you want a copy.
        </p>
      </Dialog>
    </Section>
  );
}
