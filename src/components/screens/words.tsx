"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { useApp, useData } from "@/lib/hooks";
import type { PersonalWord } from "@/lib/types";
import { Button, IconButton } from "../ui/button";
import { Segmented, TextInput } from "../ui/form";
import { EmptyState, PageHeader } from "../ui/layout";

const KINDS: { id: PersonalWord["kind"]; label: string }[] = [
  { id: "name", label: "Name" },
  { id: "word", label: "Word" },
  { id: "phrase", label: "Phrase" },
];

/** A person's own names, words and phrases, to say one at a time. */
export function WordsScreen() {
  const words = useData((d) => d.profile.personalWords);
  const add = useApp((s) => s.addPersonalWord);
  const remove = useApp((s) => s.removePersonalWord);
  const [text, setText] = useState("");
  const [kind, setKind] = useState<PersonalWord["kind"]>("name");
  const [at, setAt] = useState<number | null>(null);

  if (at !== null && words.length > 0) {
    const i = at % words.length;
    return (
      <div className="mx-auto max-w-3xl">
        <section aria-label="Your words" className="flex min-h-[28rem] flex-col rounded-card bg-night p-6 text-on-night sm:p-12">
          <p className="text-on-night-soft">
            {i + 1} of {words.length}. Say it however it comes out, or just look at it.
          </p>
          <p aria-live="polite" className="flex flex-1 items-center break-words py-10 font-display text-5xl font-semibold leading-tight sm:text-7xl">
            {words[i].text}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="lg" variant="night" onClick={() => setAt(i + 1)}>
              Next one
            </Button>
            <Button size="lg" variant="quiet" className="text-on-night hover:bg-night-raised" onClick={() => setAt(null)}>
              I’m finished
            </Button>
          </div>
        </section>
        <p className="mt-4 px-2 text-[0.9375rem] text-ink-soft">Nothing is listening and nothing is counted.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Words that matter to you"
        lead="The names, words and phrases you want to be able to say as they are, with no swapping. They stay on this device, and you can keep them beside you in a conversation."
        back={{ href: "/practice", label: "Practice" }}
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
        <Segmented legend="What is it?" options={KINDS} value={kind} onChange={setKind} />
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1 basis-60">
            <TextInput label="Add it here" value={text} onChange={(e) => setText(e.target.value)} maxLength={80} autoComplete="off" />
          </div>
          <Button type="submit" disabled={!text.trim()} className="min-h-13">
            Add
          </Button>
        </div>
      </form>

      <div className="mt-8">
        {words.length ? (
          <>
            <ul className="flex flex-wrap gap-2">
              {words.map((w) => (
                <li key={w.id} className="flex max-w-full items-center rounded-[1.75rem] bg-iris-wash pl-5">
                  <span className="min-w-0 break-words py-2 font-display font-semibold">{w.text}</span>
                  <IconButton label={`Remove ${w.text}`} onClick={() => remove(w.id)} className="hover:bg-transparent">
                    <X aria-hidden="true" className="size-4" />
                  </IconButton>
                </li>
              ))}
            </ul>
            <div className="mt-6">
              <Button size="lg" onClick={() => setAt(0)}>
                Go through them
              </Button>
            </div>
          </>
        ) : (
          <EmptyState title="Nothing here yet">Your own name is a good place to start, if you’d like one.</EmptyState>
        )}
      </div>
    </div>
  );
}
