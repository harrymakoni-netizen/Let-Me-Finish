"use client";

import { useState } from "react";
import { RATING_ITEMS, RATING_ORDER } from "@/lib/content/options";
import { getScenario } from "@/lib/content/scenarios";
import { ratedMoments, seriesFor, situationsAttempted } from "@/lib/data";
import { useData } from "@/lib/hooks";
import type { RoleplaySession } from "@/lib/types";
import { cx, formatDay } from "@/lib/util";
import { SeatingPlan } from "../seating-plan";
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
  const [limit, setLimit] = useState(PAGE);
  const moments = ratedMoments(data);
  const series = RATING_ORDER.map((key) => ({ key, points: seriesFor(moments, key) })).filter((s) => s.points.length > 0);
  const past = [...data.roleplays].sort((a, b) => b.endedAt.localeCompare(a.endedAt));
  const counts = [
    { n: situationsAttempted(data), one: "real conversation you went into", many: "real conversations you went into", main: true },
    { n: data.roleplays.length, one: "rehearsal", many: "rehearsals" },
    { n: data.practice.length, one: "exercise tried", many: "exercises tried" },
  ];

  return (
    <div>
      <PageHeader
        title="Progress"
        lead="What you’ve told us, over time. No scores, no streaks, no comparison with anyone. Numbers go up and down, and that’s ordinary."
      />
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-[1.6fr_1fr_1fr]">
        {counts.map((c) => (
          <div
            key={c.many}
            className={cx("flex flex-col-reverse justify-end rounded-card p-6 sm:p-7", c.main ? "bg-night text-on-night" : "bg-surface")}
          >
            <dt className={cx("mt-2 leading-snug", c.main ? "text-on-night-soft" : "text-ink-soft")}>{c.n === 1 ? c.one : c.many}</dt>
            <dd className="font-display text-6xl font-semibold leading-none tracking-tight">{c.n}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="felt" className="mt-14">
        <SectionTitle id="felt" detail="From your check-ins, conversations and journeys.">
          How things have felt
        </SectionTitle>
        {series.length ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {series.map(({ key, points }) => (
              <Trend key={key} title={RATING_ITEMS[key].title} low={RATING_ITEMS[key].low} high={RATING_ITEMS[key].high} points={points} />
            ))}
          </div>
        ) : (
          <EmptyState title="Nothing rated yet" action={<ButtonLink href="/home">Check in today</ButtonLink>}>
            If you choose to rate how something felt, it will show up here. You never have to.
          </EmptyState>
        )}
      </section>

      <section aria-labelledby="past" className="mt-14">
        <SectionTitle id="past" detail="Your notes, and the words themselves if you’ve chosen to keep them.">
          Past conversations
        </SectionTitle>
        {past.length ? (
          <>
            <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {past.slice(0, limit).map((r) => (
                <li key={r.id} className="@container">
                  <LinkRow
                    className="h-full"
                    href={`/progress/view?id=${r.id}`}
                    title={r.title}
                    detail={`${formatDay(r.endedAt)}, ${r.userTurns} ${r.userTurns === 1 ? "turn" : "turns"}`}
                    lead={<SeatingPlan scenario={sceneOf(r)} className="h-14 w-20" />}
                  />
                </li>
              ))}
            </ul>
            {past.length > limit ? (
              <Button variant="secondary" className="mt-4" onClick={() => setLimit(limit + 12)}>
                Show more
              </Button>
            ) : null}
          </>
        ) : (
          <EmptyState title="No conversations yet" action={<ButtonLink href="/talk">Choose a scene</ButtonLink>}>
            Each one you finish is listed here.
          </EmptyState>
        )}
      </section>
    </div>
  );
}
