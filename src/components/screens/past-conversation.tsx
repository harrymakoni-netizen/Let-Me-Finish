"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { RATING_ITEMS, RATING_ORDER } from "@/lib/content/options";
import { conversationTitle } from "@/lib/content/scenarios";
import { withoutAside } from "@/lib/conversation/aside";
import { useApp, useConsent, useData, useTx } from "@/lib/hooks";
import { count, t } from "@/lib/i18n";
import { cx, formatDay, formatDuration } from "@/lib/util";
import { SceneArt } from "../scene-art";
import { Button, ButtonLink, TextButton } from "../ui/button";
import { Dialog } from "../ui/dialog";
import { Callout, Card, NotHere, PageHeader } from "../ui/layout";
import { sceneOf } from "./progress";

export function PastConversation() {
  const id = useSearchParams().get("id") ?? "";
  const r = useData((d) => d.roleplays.find((x) => x.id === id));
  const remove = useApp((s) => s.deleteRoleplay);
  const keeps = useConsent("transcripts");
  const router = useRouter();
  const tx = useTx();
  const [confirm, setConfirm] = useState(false);

  if (!r)
    return (
      <NotHere title={t("That conversation isn’t here")} action={<ButtonLink href="/progress">{t("See your progress")}</ButtonLink>}>
        {t("It may have been deleted, or have passed the time you chose to keep things for.")}
      </NotHere>
    );

  const seconds = (new Date(r.endedAt).getTime() - new Date(r.startedAt).getTime()) / 1000;
  const rated = RATING_ORDER.filter((k) => r.ratings?.[k] !== undefined);
  const again = r.journeyId
    ? `/talk/session?journey=${r.journeyId}`
    : r.custom
      ? "/talk"
      : `/talk/session?scenario=${r.scenarioId}`;

  return (
    <div>
      <PageHeader
        title={conversationTitle(r, tx)}
        back={{ href: "/progress", label: t("Progress") }}
        actions={<SceneArt scenario={sceneOf(r)} className="aspect-[5/3] w-52 max-sm:hidden" />}
        lead={[
          formatDay(r.endedAt),
          count(r.userTurns, "{n} turn", "{n} turns"),
          ...(seconds >= 1 ? [formatDuration(seconds)] : []),
          r.mode === "text" ? t("typed") : t("spoken"),
          r.partner === "ai" ? t("with the AI partner") : t("with the scripted partner"),
        ].join(", ")}
      />
      <div className="max-w-3xl">
        {r.note ? (
          <Card className="mb-4">
            <h2 className="text-lg">{t("Your note")}</h2>
            <p className="mt-2 whitespace-pre-wrap break-words">{r.note}</p>
          </Card>
        ) : null}
        {rated.length ? (
          <Card className="mb-4">
            <h2 className="text-lg">{t("How it felt")}</h2>
            <dl className="mt-3 grid grid-cols-1 gap-x-8 gap-y-2 sm:grid-cols-2">
              {rated.map((k) => (
                <div key={k} className="flex items-baseline justify-between gap-4">
                  <dt className="text-ink-soft">{t(RATING_ITEMS[k].title)}</dt>
                  <dd className="font-semibold">{t("{n} of 5", { n: r.ratings?.[k] ?? 0 })}</dd>
                </div>
              ))}
            </dl>
          </Card>
        ) : null}

        {r.transcript?.length ? (
          <Card className="sm:p-9">
            <h2 className="text-lg">{t("What was said")}</h2>
            <ol className="mt-5 space-y-5">
              {r.transcript.map((m) => (
                <li
                  key={m.id}
                  className={cx("max-w-[85%]", m.role === "user" && "yours ml-auto w-fit rounded-[1.25rem] px-5 py-3")}
                >
                  <p className="text-sm text-ink-soft">{m.role === "user" ? t("You") : m.aside ? t("Out of the scene") : t("Partner")}</p>
                  <p className="whitespace-pre-wrap break-words font-display text-lg leading-relaxed">
                    {m.aside ? withoutAside(m.text) : m.text || t("You said it out loud")}
                  </p>
                </li>
              ))}
            </ol>
          </Card>
        ) : (
          <Callout>
            <p>
              {keeps
                ? t("The words of this conversation weren’t kept, or have been cleared since.")
                : t("The words of this conversation weren’t kept. You can choose to keep them from now on in Settings, under Privacy.")}
            </p>
          </Callout>
        )}

        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
          <ButtonLink href={again}>{r.custom && !r.journeyId ? t("Go to your scenes") : t("Have another go")}</ButtonLink>
          <TextButton className="text-ink-soft" onClick={() => setConfirm(true)}>
            {t("Delete this conversation")}
          </TextButton>
        </div>
      </div>
      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title={t("Delete this conversation?")}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(false)}>
              {t("Keep it")}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                remove(r.id);
                router.push("/progress");
              }}
            >
              {t("Delete it")}
            </Button>
          </>
        }
      >
        <p>{t("Its note, ratings and any saved words will be removed from this device. It can’t be undone.")}</p>
      </Dialog>
    </div>
  );
}
