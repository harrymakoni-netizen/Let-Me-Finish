"use client";

import { REGION_OPTIONS } from "@/lib/content/options";
import { SUPPORT_LAST_CHECKED, WORLDWIDE, supportFor } from "@/lib/content/support";
import { useApp, useData, useTx } from "@/lib/hooks";
import { ContactList } from "../support-panel";
import { Select } from "../ui/form";
import { PageHeader, SectionTitle } from "../ui/layout";

export function SupportScreen() {
  const tx = useTx();
  const region = useData((d) => d.profile.region);
  const update = useApp((s) => s.updateProfile);
  const s = supportFor(region);
  return (
    <div>
      <PageHeader title="Support" lead="Real people who can help. This app can’t monitor you or contact anyone on your behalf." />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="danger" className="rounded-card bg-danger-wash p-6 sm:p-8">
          <h2 id="danger" className="text-xl">
            In danger, or at immediate risk?
          </h2>
          <p className="mt-2 text-lg">
            Call <strong className="font-display text-2xl">{s.emergency.number}</strong>. {s.emergency.note}
          </p>
        </section>
        <div className="rounded-card bg-surface p-6 sm:p-8">
          <Select label="Where are you?" value={region} onChange={(e) => update({ region: e.target.value as typeof region })}>
            {REGION_OPTIONS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <section aria-labelledby="crisis" className="mt-12">
        <SectionTitle id="crisis">If you’re feeling low or in crisis</SectionTitle>
        <ContactList contacts={s.crisis} />
      </section>
      <section aria-labelledby="stammering" className="mt-12">
        <SectionTitle
          id="stammering"
          detail={tx("A qualified {therapist} can assess and support your speech. This app can’t.")}
        >
          {tx("{Stammering} support")}
        </SectionTitle>
        <ContactList contacts={s.stammering} />
      </section>
      <section aria-labelledby="anywhere" className="mt-12">
        <SectionTitle id="anywhere">Wherever you are</SectionTitle>
        <ContactList contacts={WORLDWIDE} />
      </section>
      <p className="mt-10 text-sm text-ink-faint">
        Details last checked {SUPPORT_LAST_CHECKED}. Services change, so confirm before relying on them.
      </p>
    </div>
  );
}
