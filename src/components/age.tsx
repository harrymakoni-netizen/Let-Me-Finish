"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useApp, useData } from "@/lib/hooks";
import { msg, t } from "@/lib/i18n";
import type { AgeGroup } from "@/lib/types";
import { Button } from "./ui/button";
import { Dialog } from "./ui/dialog";
import { CheckRow, ChoiceCards } from "./ui/form";

export const AGES: { id: AgeGroup; title: string; detail: string }[] = [
  {
    id: "child",
    title: msg("A child, with a grown-up"),
    detail: msg("Up to 12. Pretend conversations, talking games and stories, all read aloud."),
  },
  { id: "teen", title: msg("A teenager"), detail: msg("13 to 17. School, friends, a first job, and everyday things.") },
  { id: "adult", title: msg("An adult"), detail: msg("18 or over. Work, study, phone calls and everyday life.") },
];

export const GROWN_UP_CONFIRMS = msg("I’m this child’s parent or carer, or I have their permission.");

/** One address, two screens: a child gets a page of their own. */
export function ByAge({ child, children }: { child: ReactNode; children: ReactNode }) {
  const isChild = useData((d) => d.profile.ageGroup === "child");
  return <>{isChild ? child : children}</>;
}

/** Who the app is set up for, and the way to change it. */
export function AgeSection() {
  const router = useRouter();
  const now = useData((d) => d.profile.ageGroup);
  const setAgeGroup = useApp((s) => s.setAgeGroup);
  const [open, setOpen] = useState(false);
  const [next, setNext] = useState<AgeGroup>(now);
  const [grownUp, setGrownUp] = useState(false);
  const current = AGES.find((a) => a.id === now);

  const close = () => {
    setOpen(false);
    setNext(now);
    setGrownUp(false);
  };

  return (
    <div>
      <h3 className="text-xl">{t("Who is this for?")}</h3>
      <p className="mt-1 text-ink-soft">
        {t(current?.title ?? "")}. {t(current?.detail ?? "")}
      </p>
      <Button variant="secondary" size="sm" className="mt-3" onClick={() => setOpen(true)}>
        {t("Change who it’s for")}
      </Button>
      <Dialog
        open={open}
        onClose={close}
        title={t("Who is this for?")}
        footer={
          <>
            <Button variant="secondary" onClick={close}>
              {t("Cancel")}
            </Button>
            <Button
              disabled={next === now || (next === "child" && !grownUp)}
              onClick={() => {
                setAgeGroup(next, grownUp);
                close();
                router.push("/home");
              }}
            >
              {t("Change it")}
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          <ChoiceCards
            legend={t("Who is this for?")}
            legendClassName="sr-only"
            options={AGES.map((a) => ({ id: a.id, label: t(a.title), detail: t(a.detail) }))}
            value={next}
            onChange={setNext}
          />
          {next === "child" && now !== "child" ? (
            <CheckRow checked={grownUp} onChange={setGrownUp}>
              {t(GROWN_UP_CONFIRMS)}
            </CheckRow>
          ) : null}
          <p className="text-[0.9375rem] text-ink-soft">
            {t("Everything already saved on this device stays, and whoever uses it next can see it. For someone new, delete everything first and start again.")}
          </p>
        </div>
      </Dialog>
    </div>
  );
}
