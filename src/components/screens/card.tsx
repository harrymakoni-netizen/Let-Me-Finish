"use client";

import { useState } from "react";
import { useApp, useData, useTx } from "@/lib/hooks";
import { Button } from "../ui/button";
import { TextArea } from "../ui/form";
import { BackLink } from "../ui/layout";

const DEFAULT_CARD = "I {stammer}, so I may take a moment. Please bear with me.";

/** A full-screen card in the person's own words, to hold up to someone. */
export function CardScreen() {
  const tx = useTx();
  const saved = useData((d) => d.profile.cardText);
  const updateProfile = useApp((s) => s.updateProfile);
  const words = saved ?? tx(DEFAULT_CARD);
  const [draft, setDraft] = useState<string | null>(null);
  // Longer wording gets smaller type so it always fits on one screen.
  const size = words.length > 110 ? "text-[min(1.875rem,10vw)] sm:text-5xl" : words.length > 60 ? "text-[min(2.25rem,11.5vw)] sm:text-6xl" : "text-[min(3rem,13vw)] sm:text-7xl";

  if (draft !== null)
    return (
      <form
        className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-8"
        onSubmit={(e) => {
          e.preventDefault();
          updateProfile({ cardText: draft.trim() || undefined });
          setDraft(null);
        }}
      >
        <h1 className="mb-6 text-4xl">Your card</h1>
        <TextArea
          label="What should it say?"
          hint="Whatever you’d like someone to know. Leave it empty to go back to the original wording."
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={180}
          rows={4}
        />
        <div className="mt-6 flex flex-wrap gap-2">
          <Button type="submit" size="lg">
            Save
          </Button>
          <Button size="lg" variant="quiet" onClick={() => setDraft(null)}>
            Cancel
          </Button>
        </div>
      </form>
    );

  return (
    <div className="flex flex-1 flex-col bg-night px-5 text-on-night sm:px-12">
      <div className="no-print flex items-center justify-between py-3 [&_a]:text-on-night-soft [&_a:hover]:text-on-night">
        <BackLink href="/home">Today</BackLink>
        <Button size="sm" variant="quiet" className="text-on-night hover:bg-night-raised" onClick={() => setDraft(words)}>
          Change the words
        </Button>
      </div>
      <h1 className="sr-only">Your card</h1>
      <p className={`flex flex-1 items-center whitespace-pre-wrap break-words pb-16 font-display font-semibold leading-[1.15] ${size}`}>
        <span className="min-w-0 max-w-[20ch]">{words}</span>
      </p>
    </div>
  );
}
