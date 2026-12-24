"use client";

import { KIDS_GAMES, KIDS_PLACES, KIDS_TALKS, STORIES } from "@/lib/content/kids";
import { useTx } from "@/lib/hooks";
import { t } from "@/lib/i18n";
import { cx } from "@/lib/util";
import { PageHeader, SectionTitle } from "../ui/layout";
import { PictureTile, SceneTile, tileGrid } from "./tiles";

export function KidsTalk() {
  const tx = useTx();
  return (
    <div className="@container">
      <PageHeader title={t("Who shall we talk to?")} lead={t("Choose a picture. Everyone in here waits for you.")} />
      <div className="space-y-14">
        {KIDS_PLACES.map((place, i) => (
          <section key={place.title} aria-labelledby={`place-${i}`}>
            <SectionTitle id={`place-${i}`}>{t(place.title)}</SectionTitle>
            <div className={cx(tileGrid, place.talks.length > 3 ? "lg:grid-cols-4" : "sm:grid-cols-3")}>
              {KIDS_TALKS.filter((s) => place.talks.includes(s.id)).map((s) => (
                <SceneTile key={s.id} scenario={s} tx={tx} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

const LIGHTS = ["everyday", "work", "phone"] as const;

export function KidsPlay() {
  const tx = useTx();
  return (
    <div className="@container">
      <PageHeader title={t("Play")} lead={t("There are no wrong answers in here.")} />
      <section aria-labelledby="games">
        <SectionTitle id="games">{t("Games")}</SectionTitle>
        <div className={`${tileGrid} sm:grid-cols-3`}>
          {KIDS_GAMES.map((s) => (
            <SceneTile key={s.id} scenario={s} tx={tx} />
          ))}
        </div>
      </section>
      <section aria-labelledby="stories-title" id="stories" className="mt-14 scroll-mt-24">
        <SectionTitle id="stories-title">{t("Stories")}</SectionTitle>
        <div className={`${tileGrid} lg:grid-cols-4`}>
          {STORIES.map((s, i) => (
            <PictureTile
              key={s.id}
              href={`/practice/view?id=${s.id}`}
              // The picture on its second page is always the one that says what it is about.
              art={s.pages[1].art}
              light={LIGHTS[i % LIGHTS.length]}
              title={tx(s.title)}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
