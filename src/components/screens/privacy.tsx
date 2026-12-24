"use client";

import { CONSENTS, CONSENT_ORDER } from "@/lib/consent";
import { useTx } from "@/lib/hooks";
import { msg, t } from "@/lib/i18n";
import { PageHeader } from "../ui/layout";

const SHORT = [
  msg("What you add lives in this browser. You can take a copy or delete all of it in Settings."),
  msg("Let Me Finish never records or stores audio. The words of a conversation are kept only if you ask, and then expire."),
  msg("There are no adverts, no tracking and no selling of data, and nothing is inferred about your speech or feelings."),
  msg(
    "With the AI partner on, the words of the conversation, the scene and your language go to the AI provider to produce each reply. Nothing else does.",
  ),
];

const MORE = [
  {
    title: msg("Children and teenagers"),
    lines: [
      msg(
        "Up to 12, a grown-up sets the app up. There is no microphone, no typing and no AI, so nothing a child says is heard or kept.",
      ),
      msg(
        "For a child, the app saves which scenes they tried and how they said each one felt. That stays on this device, and a grown-up can clear it at any time.",
      ),
      msg(
        "From 13 to 17 there is no AI partner. The microphone works only if they turn it on, and anyone under 16 is told to ask a parent or carer first.",
      ),
      msg("The age you choose is saved on this device like everything else. Nobody is sent it."),
    ],
  },
  {
    title: msg("Voices"),
    lines: [
      msg(
        "The natural voices are made by a computer in advance and come with the app. To play a line, your browser fetches a sound file from this site. Nothing you say or type goes with the request.",
      ),
      msg(
        "If you use your device’s own voices instead, most of them speak without a connection. Any marked “needs a connection” send the words they read out to the company that makes them.",
      ),
    ],
  },
  {
    title: msg("Staying safe"),
    lines: [
      msg(
        "The app looks for words that suggest someone may be in danger, so that it can show who to call. That happens on this device, and nobody is told.",
      ),
      msg("If you send us a report, we get only what the form shows you."),
    ],
  },
];

export function PrivacyScreen() {
  const tx = useTx();
  return (
    <div className="max-w-3xl">
      <PageHeader
        title={t("Privacy")}
        lead={t("The plain version. This is a working concept, so it isn’t legal advice or a finished privacy policy.")}
      >
        <ul className="mt-10 list-disc space-y-4 pl-5 text-lg leading-relaxed marker:text-voice sm:text-xl sm:leading-relaxed">
          {SHORT.map((line) => (
            <li key={line} className="pl-2">
              {t(line)}
            </li>
          ))}
        </ul>
      </PageHeader>
      <div className="space-y-12">
        {MORE.map((part) => (
          <section key={part.title} className="prose-lmf max-w-none">
            <h2 className="text-3xl sm:text-4xl">{t(part.title)}</h2>
            <ul className="text-lg">
              {part.lines.map((line) => (
                <li key={line}>{t(line)}</li>
              ))}
            </ul>
          </section>
        ))}
        <section>
          <h2 className="mb-2 text-3xl sm:text-4xl">{t("What you’re asked, and when")}</h2>
          <p className="text-ink-soft">
            {t("Each of these is a separate choice. All but the first can be switched off in Settings at any time.")}
          </p>
          <div className="mt-6 space-y-3">
            {CONSENT_ORDER.map((p) => (
              <section key={p} className="prose-lmf max-w-none rounded-card bg-surface p-6 sm:p-8">
                <h3 className="text-xl">{t(CONSENTS[p].title)}</h3>
                <p>{tx(CONSENTS[p].summary)}</p>
                <ul className="text-ink-soft">
                  {CONSENTS[p].details.map((d) => (
                    <li key={d}>{tx(d)}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
