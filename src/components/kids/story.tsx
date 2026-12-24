"use client";

import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { getStory, type Story } from "@/lib/content/kids";
import { useLanding, useTx } from "@/lib/hooks";
import { t } from "@/lib/i18n";
import { prefetchClips } from "@/lib/speech/clips";
import { chosenAccent } from "@/lib/speech/voice";
import { cx } from "@/lib/util";
import { Picture } from "../scene-art";
import { Button, ButtonLink, TextButton } from "../ui/button";
import { BackLink, NotHere } from "../ui/layout";
import { Listen, useNarrator } from "./narrator";

const LIGHTS = ["everyday", "work", "phone"] as const;

export function KidsStory() {
  const story = getStory(useSearchParams().get("id"));
  if (!story)
    return (
      <NotHere title={t("That story isn’t here")} action={<ButtonLink href="/practice#stories">{t("More stories")}</ButtonLink>}>
        {t("There are others to choose from.")}
      </NotHere>
    );
  return <Pages key={story.id} story={story} />;
}

/** One picture and a few words at a time. Once Dot has read a page out, turning over reads the next one too. */
function Pages({ story }: { story: Story }) {
  const tx = useTx();
  const narrator = useNarrator();
  const [at, setAt] = useState(0);
  const [aloud, setAloud] = useState(false);
  const heading = useLanding(at);
  const page = story.pages[at];
  const last = at === story.pages.length - 1;

  useEffect(() => {
    void prefetchClips(
      chosenAccent(),
      "guide",
      story.pages.map((p) => tx(p.text)),
    );
  }, [story, tx]);

  const turnTo = (next: number) => {
    setAt(next);
    if (aloud) narrator.say(tx(story.pages[next].text));
    else narrator.hush();
  };

  return (
    // Edge to edge and all the way down: there is nothing on the page but the story.
    <div className="stage band -mb-32 min-h-[calc(100dvh-4rem)] pb-28 pt-3 sm:pt-6 lg:-mb-24 lg:min-h-[calc(100dvh-4.5rem)] lg:pb-10">
      <div className="flex items-center justify-between gap-4">
        <BackLink href="/practice#stories">{t("Stories")}</BackLink>
        <ol className="flex gap-2" aria-label={t("Page {n} of {total}", { n: at + 1, total: story.pages.length })}>
          {story.pages.map((p, i) => (
            <li
              key={p.art}
              className={cx("size-3 rounded-full transition-colors", i === at ? "bg-voice" : i < at ? "bg-ink-soft" : "bg-line")}
            />
          ))}
        </ol>
      </div>

      <div className="mt-5 grid grid-cols-1 items-center gap-x-14 gap-y-6 short:grid-cols-[1fr_2fr] lg:mt-10 lg:min-h-[26rem] lg:grid-cols-2">
        <div key={page.art} className="rise">
          <Picture
            art={page.art}
            light={LIGHTS[at % LIGHTS.length]}
            className="mx-auto aspect-[5/3] w-full max-w-xs short:max-w-64 sm:max-w-md lg:max-w-none"
          />
        </div>
        <div>
          <h1
            ref={heading}
            tabIndex={-1}
            className={cx("outline-none", at === 0 ? "break-words text-[min(2.25rem,13vw)] sm:text-5xl short:text-3xl" : "sr-only")}
          >
            {tx(story.title)}
          </h1>
          <p
            aria-live={aloud ? "off" : "polite"}
            className={cx(
              "font-display text-2xl leading-snug sm:text-3xl sm:leading-snug short:text-xl short:leading-snug",
              at === 0 && "mt-4",
            )}
          >
            {tx(page.text)}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3 lg:mt-9">
            {at > 0 ? (
              <button
                type="button"
                onClick={() => turnTo(at - 1)}
                aria-label={t("Back a page")}
                className="inline-flex size-14 items-center justify-center rounded-full border-2 border-line-strong bg-ground transition-colors hover:border-ink"
              >
                <ArrowLeft aria-hidden="true" className="size-5" />
              </button>
            ) : null}
            <Listen narrator={narrator} lines={[tx(page.text)]} onPress={setAloud} className="min-h-14" />
            {last ? (
              <ButtonLink href="/practice#stories" variant="voice" size="lg" className="ml-auto lg:ml-0">
                {t("The end")}
              </ButtonLink>
            ) : (
              <Button
                variant="voice"
                size="lg"
                className="ml-auto lg:ml-0"
                iconAfter={<ArrowRight aria-hidden="true" className="size-5" />}
                onClick={() => turnTo(at + 1)}
              >
                {t("Next")}
              </Button>
            )}
          </div>
          {last ? (
            <TextButton onClick={() => turnTo(0)} className="mt-3">
              <RotateCcw aria-hidden="true" className="size-4" />
              {t("From the beginning")}
            </TextButton>
          ) : null}
        </div>
      </div>
    </div>
  );
}
