"use client";

import { REGION_OPTIONS } from "@/lib/content/options";
import { SUPPORT_LAST_CHECKED, crisisLines, emergencyNumber, supportFor, worldwide } from "@/lib/content/support";
import { useApp, useData, useTx } from "@/lib/hooks";
import { t } from "@/lib/i18n";
import { formatDate } from "@/lib/util";
import { rich } from "../language";
import { ContactList } from "../support-panel";
import { Select } from "../ui/form";
import { PageHeader, SectionTitle } from "../ui/layout";

export function SupportScreen() {
  const tx = useTx();
  const { region, ageGroup } = useData((d) => d.profile);
  const update = useApp((s) => s.updateProfile);
  const s = supportFor(region);
  return (
    <div>
      <PageHeader title={t("Support")} lead={t("Real people who can help. This app can’t monitor you or contact anyone on your behalf.")} />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="danger" className="rounded-card bg-danger-wash p-6 sm:p-8">
          <h2 id="danger" className="text-xl">
            {t("In danger, or at immediate risk?")}
          </h2>
          <p className="mt-2 text-lg">
            {rich("Call <b>{number}</b>.", { b: (n) => <strong className="font-display text-2xl">{n}</strong> }, { number: emergencyNumber(region) })}{" "}
            {s.emergency.note ? t(s.emergency.note) : ""}
          </p>
        </section>
        <div className="rounded-card bg-surface p-6 sm:p-8">
          <Select label={t("Where are you?")} value={region} onChange={(e) => update({ region: e.target.value as typeof region })}>
            {REGION_OPTIONS.map((r) => (
              <option key={r.id} value={r.id}>
                {t(r.label)}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <section aria-labelledby="crisis" className="mt-12">
        <SectionTitle id="crisis">{t("If you’re feeling low or in crisis")}</SectionTitle>
        <ContactList contacts={crisisLines(region, ageGroup)} />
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
        <SectionTitle id="anywhere">{t("Wherever you are")}</SectionTitle>
        <ContactList contacts={worldwide(ageGroup)} />
      </section>
      {/* The page is made in advance, before anyone's way of writing dates is known. */}
      <p className="mt-10 text-sm text-ink-faint" suppressHydrationWarning>
        {t("Details last checked {date}. Services change, so confirm before relying on them.", { date: formatDate(SUPPORT_LAST_CHECKED) })}
      </p>
    </div>
  );
}
