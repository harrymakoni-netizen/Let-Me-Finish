"use client";

import { ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { CONSENTS } from "@/lib/consent";
import { useApp, useConsent, useTx } from "@/lib/hooks";
import { t } from "@/lib/i18n";
import type { ConsentPurpose } from "@/lib/types";
import { Button } from "./ui/button";

/** The specifics of one consent, in plain language, on request. */
export function ConsentDetails({ purpose }: { purpose: ConsentPurpose }) {
  const tx = useTx();
  const def = CONSENTS[purpose];
  return (
    <details>
      <summary className="inline-flex min-h-11 cursor-pointer items-center text-[0.9375rem] font-semibold text-sea">
        {t("What this means")}
        <span className="sr-only">: {t(def.title)}</span>
      </summary>
      <ul className="mb-3 mt-1 list-disc space-y-1.5 pl-5 text-[0.9375rem] text-ink-soft">
        {def.details.map((d) => (
          <li key={d}>{tx(d)}</li>
        ))}
        <li>{t("If you switch it off later: {effect}", { effect: tx(def.whenOff) })}</li>
      </ul>
    </details>
  );
}

/**
 * Asks for one consent at the moment it is needed, with a real alternative.
 * Renders nothing once the consent is in place.
 */
export function ConsentCard({
  purpose,
  allowLabel,
  alternative,
}: {
  purpose: ConsentPurpose;
  allowLabel: string;
  alternative?: ReactNode;
}) {
  const tx = useTx();
  const granted = useConsent(purpose);
  const setConsent = useApp((s) => s.setConsent);
  if (granted) return null;
  const def = CONSENTS[purpose];
  return (
    <section aria-label={t(def.title)} className="rounded-field bg-sea-wash p-5">
      <h3 className="flex items-center gap-2.5 text-lg">
        <ShieldCheck aria-hidden="true" className="size-5 shrink-0 text-sea" />
        {t(def.title)}
      </h3>
      <p className="mt-2">{tx(def.summary)}</p>
      <ConsentDetails purpose={purpose} />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Button onClick={() => setConsent(purpose, true)}>{allowLabel}</Button>
        {alternative}
      </div>
    </section>
  );
}
