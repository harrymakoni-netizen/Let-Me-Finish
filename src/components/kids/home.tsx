"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DOT, KIDS_SCENARIOS } from "@/lib/content/kids";
import { conversationTitle, sceneWords } from "@/lib/content/scenarios";
import { useData, useNow, useTx } from "@/lib/hooks";
import { t } from "@/lib/i18n";
import { SceneArt } from "../scene-art";
import { ButtonLink } from "../ui/button";
import { Band, SectionTitle, titleClass } from "../ui/layout";
import { DotSays, useNarrator } from "./narrator";
import { PictureTile, tileGrid } from "./tiles";

/** A different one each day, and the same one all day. */
function ideaFor(now: Date) {
  const day = Math.floor((now.getTime() - now.getTimezoneOffset() * 60_000) / 86_400_000);
  return KIDS_SCENARIOS[day % KIDS_SCENARIOS.length];
}

export function KidsHome() {
  const tx = useTx();
  const narrator = useNarrator();
  const idea = ideaFor(useNow());
  const ideaWords = sceneWords(idea, tx);
  const name = useData((d) => d.profile.preferredName);
  const active = useData((d) => d.activeConversation);

  return (
    <div className="@container">
      <Band>
        <h1 className={titleClass}>{name ? t("Hello, {name}!", { name }) : t("Hello!")}</h1>
        <DotSays narrator={narrator} lines={[t(DOT.hello)]} className="mt-8 max-w-2xl" />
      </Band>

      {active ? (
        <div className="mb-10 flex flex-wrap items-center justify-between gap-4 rounded-card bg-sea-wash px-5 py-4 sm:px-7">
          <p>
            <span className="block text-ink-soft">{t("You were in the middle of this one:")}</span>
            <span className="font-display text-xl font-semibold">{conversationTitle(active, tx)}</span>
          </p>
          <ButtonLink href="/talk/session?resume=1">{t("Carry on")}</ButtonLink>
        </div>
      ) : null}

      <section aria-labelledby="idea">
        <SectionTitle id="idea">{t("Today’s idea")}</SectionTitle>
        <Link
          href={`/talk/session?scenario=${idea.id}`}
          className="group flex items-center gap-x-8 gap-y-4 rounded-card bg-surface p-4 transition-colors duration-200 hover:bg-sea-wash max-sm:flex-col max-sm:text-center sm:p-7"
        >
          <SceneArt scenario={idea} className="aspect-[5/3] w-full max-w-56 shrink-0 sm:w-2/5 sm:max-w-sm" />
          <span className="min-w-0 max-sm:w-full">
            <span className="block font-display text-2xl font-semibold leading-tight sm:text-4xl">{ideaWords.title}</span>
            <span className="mt-1.5 block text-lg leading-snug text-ink-soft sm:mt-2">{ideaWords.summary}</span>
            <span className="mt-4 inline-flex min-h-14 items-center gap-3 rounded-xl bg-voice px-7 text-lg font-semibold text-on-voice transition-colors group-hover:bg-voice-deep max-sm:w-full max-sm:justify-center sm:mt-6">
              {t("Let’s go!")}
              <ArrowRight aria-hidden="true" className="size-5" />
            </span>
          </span>
        </Link>
      </section>

      <section aria-labelledby="more" className="mt-14">
        <SectionTitle id="more">{t("Or choose something")}</SectionTitle>
        <div className={`${tileGrid} sm:grid-cols-3`}>
          <PictureTile
            href="/talk"
            art="kids-talk"
            title={t("Talk")}
            detail={t("Pretend you’re at school, in the playground, or on the phone.")}
          />
          <PictureTile
            href="/practice"
            art="kids-play"
            light="work"
            title={t("Play")}
            detail={t("Silly questions, and stories you make up.")}
          />
          <PictureTile
            href="/practice#stories"
            art="kids-stories"
            light="phone"
            title={t("Stories")}
            detail={t("Short ones, about talking and taking turns.")}
            className="max-sm:col-span-full max-sm:mx-auto max-sm:w-[calc(50%-0.375rem)] @max-2xs:w-full"
          />
        </div>
      </section>
    </div>
  );
}
