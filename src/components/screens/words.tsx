"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { useApp, useData, useLanding } from "@/lib/hooks";
import { msg, t } from "@/lib/i18n";
import type { PersonalWord } from "@/lib/types";
import { Button, IconButton } from "../ui/button";
import { Segmented, TextInput } from "../ui/form";
import { Band, EmptyState, PageHeader } from "../ui/layout";

const KINDS: { id: PersonalWord["kind"]; label: string }[] = [
  { id: "name", label: msg("Name") },
  { id: "word", label: msg("Word") },
  { id: "phrase", label: msg("Phrase") },
];

/** A person's own names, words and phrases, to say one at a time. */
export function WordsScreen() {
  const words = useData((d) => d.profile.personalWords);
  const add = useApp((s) => s.addPersonalWord);
  const remove = useApp((s) => s.removePersonalWord);
  const [text, setText] = useState("");
  const [kind, setKind] = useState<PersonalWord["kind"]>("name");
  const [at, setAt] = useState<number | null>(null);
  const landing = useLanding(at === null ? "list" : "words");

  if (at !== null && words.length > 0) {
    const i = at % words.length;
    return (
      <div>
        <Band>
          <div className="flex min-h-[28rem] flex-col">
            <h1 ref={landing} tabIndex={-1} className="sr-only">
              {t("Your words, one at a time")}
            </h1>
            <p className="text-ink-soft">
              {t("{n} of {total}. Say it however it comes out, or just look at it.", { n: i + 1, total: words.length })}
            </p>
            <p
              aria-live="polite"
              className="flex min-w-0 flex-1 items-center py-10 font-display text-[min(3.5rem,13vw)] font-semibold leading-[1.05] tracking-tight wrap-anywhere sm:text-8xl"
            >
              {words[i].text}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="lg" variant="voice" onClick={() => setAt(i + 1)}>
                {t("Next one")}
              </Button>
              <Button size="lg" variant="quiet" onClick={() => setAt(null)}>
                {t("I’m finished")}
              </Button>
            </div>
          </div>
        </Band>
        <p className="text-ink-soft">{t("Nothing is listening and nothing is counted.")}</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <PageHeader
        titleRef={landing}
        title={t("Words that matter to you")}
        lead={t("The names, words and phrases you want to be able to say as they are, with no swapping. They stay on this device, and you can keep them beside you in a conversation.")}
        back={{ href: "/practice", label: t("Practice") }}
      />
      <form
        className="space-y-5 rounded-card bg-surface p-5 sm:p-7"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          add(text, kind);
          setText("");
        }}
      >
        <Segmented legend={t("What is it?")} options={KINDS.map((k) => ({ ...k, label: t(k.label) }))} value={kind} onChange={setKind} />
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1 basis-60">
            <TextInput
              label={t("Add it here")}
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={80}
              autoComplete="off"
            />
          </div>
          <Button type="submit" disabled={!text.trim()} className="min-h-13">
            {t("Add")}
          </Button>
        </div>
      </form>

      <div className="mt-8">
        {words.length ? (
          <>
            <ul className="flex flex-wrap gap-2">
              {words.map((w) => (
                <li key={w.id} className="yours flex max-w-full items-center rounded-xl pl-5">
                  <span className="min-w-0 break-words py-2 font-display text-lg font-semibold">{w.text}</span>
                  <IconButton label={t("Remove {word}", { word: w.text })} onClick={() => remove(w.id)} className="hover:bg-transparent">
                    <X aria-hidden="true" className="size-4" />
                  </IconButton>
                </li>
              ))}
            </ul>
            <div className="mt-6">
              <Button size="lg" onClick={() => setAt(0)}>
                {t("Go through them")}
              </Button>
            </div>
          </>
        ) : (
          <EmptyState title={t("Nothing here yet")}>{t("Your own name is a good place to start, if you’d like one.")}</EmptyState>
        )}
      </div>
    </div>
  );
}
