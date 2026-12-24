"use client";

import { useState } from "react";
import { RATING_ITEMS, RATING_ORDER } from "@/lib/content/options";
import { conversationTitle, getScenario } from "@/lib/content/scenarios";
import { ratedMoments, seriesFor, situationsAttempted } from "@/lib/data";
import { useData, useTx } from "@/lib/hooks";
import { count, t } from "@/lib/i18n";
import type { RoleplaySession } from "@/lib/types";
import { cx, formatDay } from "@/lib/util";
import { SceneArt } from "../scene-art";
import { Trend } from "../trend";
import { Button, ButtonLink } from "../ui/button";
import { EmptyState, LinkRow, PageHeader, SectionTitle } from "../ui/layout";

const PAGE = 6;

export function sceneOf(r: RoleplaySession) {
  return (
    getScenario(r.scenarioId) ?? { id: r.scenarioId, channel: r.custom?.channel ?? ("in_person" as const), role: "stranger" as const }
  );
}

export function ProgressScreen() {
  const data = useData((d) => d);
  const tx = useTx();
  const [limit, setLimit] = useState(PAGE);
  const moments = ratedMoments(data);
  const series = RATING_ORDER.map((key) => ({ key, points: seriesFor(moments, key) })).filter((s) => s.points.length > 0);
  const past = [...data.roleplays].sort((a, b) => b.endedAt.localeCompare(a.endedAt));
  const counts = [
    {
      n: situationsAttempted(data),
      label: count(situationsAttempted(data), "real conversation you went into", "real conversations you went into"),
      main: true,
    },
    { n: data.roleplays.length, label: count(data.roleplays.length, "rehearsal", "rehearsals") },
    { n: data.practice.length, label: count(data.practice.length, "exercise tried", "exercises tried") },
  ];

  return (
    <div>
      <PageHeader
        title={t("Progress")}
        lead={t("What you’ve told us, over time. No scores, no streaks, no comparison with anyone. Numbers go up and down, and that’s ordinary.")}
      >
        <dl className="mt-10 grid grid-cols-1 gap-x-10 gap-y-6 sm:mt-14 sm:grid-cols-[1.4fr_1fr_1fr]">
          {counts.map((c) => (
            <div key={c.label} className="flex items-baseline gap-4 border-t border-line-strong pt-4 sm:flex-col sm:gap-1">
              <dt className="order-2 leading-snug text-ink-soft sm:mt-2">{c.label}</dt>
              <dd className={cx("font-display font-semibold leading-none tracking-tight", c.main ? "text-6xl text-voice sm:text-8xl" : "text-5xl sm:text-8xl")}>
                {c.n}
              </dd>
            </div>
          ))}
        </dl>
      </PageHeader>

      <section aria-labelledby="felt">
        <SectionTitle id="felt" detail={t("From your check-ins, conversations and journeys.")}>
          {t("How things have felt")}
        </SectionTitle>
        {series.length ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {series.map(({ key, points }) => (
              <Trend key={key} title={t(RATING_ITEMS[key].title)} low={t(RATING_ITEMS[key].low)} high={t(RATING_ITEMS[key].high)} points={points} />
            ))}
          </div>
        ) : (
          <EmptyState title={t("Nothing rated yet")} action={<ButtonLink href="/home">{t("Check in today")}</ButtonLink>}>
            {t("If you choose to rate how something felt, it will show up here. You never have to.")}
          </EmptyState>
        )}
      </section>

      <section aria-labelledby="past" className="mt-14">
        <SectionTitle id="past" detail={t("Your notes, and the words themselves if you’ve chosen to keep them.")}>
          {t("Past conversations")}
        </SectionTitle>
        {past.length ? (
          <>
            <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {past.slice(0, limit).map((r) => (
                <li key={r.id} className="@container">
                  <LinkRow
                    className="h-full"
                    href={`/progress/view?id=${r.id}`}
                    title={conversationTitle(r, tx)}
                    detail={`${formatDay(r.endedAt)}, ${count(r.userTurns, "{n} turn", "{n} turns")}`}
                    lead={<SceneArt scenario={sceneOf(r)} className="h-14 w-24 rounded-b-sm @max-xs:h-9.5 @max-xs:w-16" />}
                  />
                </li>
              ))}
            </ul>
            {past.length > limit ? (
              <Button variant="secondary" className="mt-4" onClick={() => setLimit(limit + 12)}>
                {t("Show more")}
              </Button>
            ) : null}
          </>
        ) : (
          <EmptyState title={t("No conversations yet")} action={<ButtonLink href="/talk">{t("Choose a scene")}</ButtonLink>}>
            {t("Each one you finish is listed here.")}
          </EmptyState>
        )}
      </section>
    </div>
  );
}
