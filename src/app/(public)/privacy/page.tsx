import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/layout";
import { CONSENTS, CONSENT_ORDER } from "@/lib/consent";
import { makeTx } from "@/lib/terms";

export const metadata: Metadata = { title: "Privacy" };

const tx = makeTx("stammer");

const SHORT = [
  "Your data lives in this browser. You can take a copy or delete all of it in Settings.",
  "Let Me Finish never records or stores audio. The words of a conversation are kept only if you ask, and then expire.",
  "There are no adverts, no tracking and no selling of data, and nothing is inferred about your speech or feelings.",
  "With the AI partner on, the conversation text and the scene go to the AI provider to produce each reply. Nothing else does.",
];

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Privacy" lead="The plain version. This is a working concept, so it isn’t legal advice or a finished privacy policy." />
      <ul className="space-y-4 rounded-card bg-night p-6 text-lg leading-relaxed text-on-night sm:p-10">
        {SHORT.map((line) => (
          <li key={line} className="flex gap-4">
            <span aria-hidden="true" className="mt-2.5 size-2.5 shrink-0 rounded-full bg-night-iris" />
            {line}
          </li>
        ))}
      </ul>
      <h2 className="mb-2 mt-14 text-3xl">What you’re asked, and when</h2>
      <p className="text-ink-soft">Each of these is a separate choice. All but the first can be switched off in Settings at any time.</p>
      <div className="mt-6 space-y-3">
        {CONSENT_ORDER.map((p) => (
          <section key={p} className="prose-lmf max-w-none rounded-card bg-surface p-6 sm:p-8">
            <h3 className="text-xl">{CONSENTS[p].title}</h3>
            <p>{tx(CONSENTS[p].summary)}</p>
            <ul className="text-ink-soft">
              {CONSENTS[p].details.map((d) => (
                <li key={d}>{tx(d)}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
