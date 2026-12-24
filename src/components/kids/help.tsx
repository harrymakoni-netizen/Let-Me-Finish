"use client";

import { Phone } from "lucide-react";
import { DOT } from "@/lib/content/kids";
import { REGION_OPTIONS } from "@/lib/content/options";
import { crisisLines, emergencyNumber, supportFor } from "@/lib/content/support";
import { useData } from "@/lib/hooks";
import { t } from "@/lib/i18n";
import { rich } from "../language";
import { ContactList } from "../support-panel";
import { Band, SectionTitle, titleClass } from "../ui/layout";
import { DotSays, useNarrator } from "./narrator";

export function KidsHelp() {
  const narrator = useNarrator();
  const { region, ageGroup } = useData((d) => d.profile);
  const { emergency } = supportFor(region);
  const place = region === "other" ? undefined : REGION_OPTIONS.find((r) => r.id === region)?.label;
  return (
    <div>
      <Band>
        <h1 className={titleClass}>{t("Help")}</h1>
        <DotSays narrator={narrator} lines={[t(DOT.help)]} mood="caring" className="mt-8 max-w-3xl" />
      </Band>
      <section aria-labelledby="danger" className="rounded-card bg-danger-wash p-6 sm:p-8">
        <h2 id="danger" className="text-2xl">
          {t("In danger right now?")}
        </h2>
        <p className="mt-2 flex flex-wrap items-center gap-x-3 text-xl">
          <Phone aria-hidden="true" className="size-6 text-danger" />
          <span>
            {rich(
              "Call <b>{number}</b>.",
              { b: (n) => <strong className="font-display text-3xl">{n}</strong> },
              { number: emergencyNumber(region) },
            )}{" "}
            {emergency.note ? t(emergency.note) : ""}
          </span>
        </p>
      </section>
      <section aria-labelledby="people" className="mt-12">
        <SectionTitle id="people" detail={t("It’s their job to listen, and nothing is too small to talk about.")}>
          {t("People you can talk to")}
        </SectionTitle>
        <ContactList contacts={crisisLines(region, ageGroup)} />
        <p className="mt-5 text-[0.9375rem] text-ink-soft">
          {place ? t("Showing support for {place}.", { place: t(place) }) : null}{" "}
          {t("A grown-up can change the country in Grown-ups.")}
        </p>
      </section>
    </div>
  );
}
