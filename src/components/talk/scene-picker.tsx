"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { SceneArt } from "@/components/scene-art";
import { Button, ButtonLink, IconButton } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Segmented } from "@/components/ui/form";
import { PageHeader, SectionTitle, Tag } from "@/components/ui/layout";
import { conversationTitle, CUSTOM_SCENARIO_ID, namesFrom, scenariosFor, type Scenario } from "@/lib/content/scenarios";
import { sessionRecord } from "@/lib/conversation/launch";
import { fetchStatus } from "@/lib/conversation/partner-client";
import { useApp, useConsent, useData, useOnline, useTx } from "@/lib/hooks";
import { t } from "@/lib/i18n";
import type { SavedScene } from "@/lib/types";

type Channel = "all" | Scenario["channel"];

export function ScenePicker() {
  const tx = useTx();
  const daily = useSearchParams().get("daily") ? "&daily=1" : "";
  const situations = useData((d) => d.profile.situationIds);
  const age = useData((d) => d.profile.ageGroup);
  const active = useData((d) => d.activeConversation);
  const scenes = useData((d) => d.scenes);
  const removeScene = useApp((s) => s.removeScene);
  const [channel, setChannel] = useState<Channel>("all");
  const [removing, setRemoving] = useState<SavedScene | null>(null);
  const partnerLine = usePartnerLine();

  const all = useMemo(() => scenariosFor(situations, age), [situations, age]);
  const shown = all.filter((s) => channel === "all" || s.channel === channel);
  const matches = (s: Scenario) => s.situations.some((id) => situations.includes(id));

  const endActive = () => {
    const state = useApp.getState();
    const snap = state.data.activeConversation;
    if (!snap) return;
    const record = sessionRecord(snap, state.data);
    if (record) state.finishRoleplay(record);
    else state.saveConversation(null);
  };

  return (
    <div>
      <PageHeader title={t("Talk")} lead={t("Rehearse a real conversation with a partner who waits. Your turn ends when you say it does.")} />

      {active ? (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-card bg-sea-wash px-5 py-4 sm:px-7">
          <p>
            <span className="block font-semibold">{t("You’re part-way through a conversation.")}</span>
            <span className="text-ink-soft">{conversationTitle(active, tx)}</span>
          </p>
          <div className="flex flex-wrap gap-2">
            <ButtonLink href="/talk/session?resume=1" size="sm">
              {t("Carry on")}
            </ButtonLink>
            <Button size="sm" variant="secondary" onClick={endActive}>
              {t("End it")}
            </Button>
          </div>
        </div>
      ) : null}

      <section aria-labelledby="scenes-title">
        <h2 id="scenes-title" className="sr-only">
          {t("Scenes")}
        </h2>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <Segmented<Channel>
            legend={t("Which scenes")}
            hideLegend
            options={[
              { id: "all", label: t("All") },
              { id: "in_person", label: t("Face to face") },
              { id: "phone", label: t("On the phone") },
            ]}
            value={channel}
            onChange={setChannel}
          />
          <p aria-hidden="true" className="flex items-center gap-4 text-[0.9375rem] text-ink-soft">
            <span className="inline-flex items-center gap-2">
              <span className="size-3 rounded-full bg-(--art-you) forced-color-adjust-none" /> {t("You")}
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="size-3 rounded-full bg-(--art-them) forced-color-adjust-none" /> {t("Them")}
            </span>
          </p>
        </div>
        <ul className="grid grid-cols-1 gap-x-8 gap-y-7 sm:grid-cols-2 sm:gap-y-12 lg:grid-cols-3">
          {shown.map((s) => (
            <li key={s.id} className="@container">
              <SceneTile
                href={`/talk/session?scenario=${s.id}${daily}`}
                scenario={s}
                title={tx(s.title)}
                detail={tx(s.summary)}
                meta={
                  s.channel === "phone"
                    ? t("Phone call, about {n} min", { n: s.minutes })
                    : t("Face to face, about {n} min", { n: s.minutes })
                }
                chosen={matches(s)}
              />
            </li>
          ))}
        </ul>
        {partnerLine ? (
          <p className="mt-5 text-[0.9375rem] text-ink-soft" role="status">
            {partnerLine}
          </p>
        ) : null}
      </section>

      <section aria-labelledby="yours-title" className="mt-14">
        <SectionTitle
          id="yours-title"
          detail={t("Describe a conversation you really have coming up, and rehearse exactly that.")}
          action={
            <ButtonLink href="/talk/scene" variant="secondary" icon={<Plus aria-hidden="true" className="size-5" />}>
              {t("Write a scene")}
            </ButtonLink>
          }
        >
          {t("Your own scenes")}
        </SectionTitle>
        {scenes.length ? (
          <ul className="grid grid-cols-1 gap-x-8 gap-y-7 sm:grid-cols-2 sm:gap-y-12 lg:grid-cols-3">
            {scenes.map((scene) => (
              <li key={scene.id} className="@container">
                <SceneTile
                  href={`/talk/session?scene=${scene.id}${daily}`}
                  scenario={{ id: CUSTOM_SCENARIO_ID, channel: scene.channel, role: "stranger" }}
                  title={scene.title || t("My own scene")}
                  detail={t("With {name}", { name: namesFrom(scene.partner).mid })}
                  meta={scene.channel === "phone" ? t("Phone call") : t("Face to face")}
                />
                <div className="-ml-3.5 mt-1 flex">
                  <Link
                    href={`/talk/scene?id=${scene.id}`}
                    aria-label={t("Edit “{title}”", { title: scene.title || t("My own scene") })}
                    title={t("Edit")}
                    className="inline-flex size-12 items-center justify-center rounded-xl text-ink-soft hover:bg-sunk hover:text-ink"
                  >
                    <Pencil aria-hidden="true" className="size-[1.125rem]" />
                  </Link>
                  <IconButton label={t("Delete “{title}”", { title: scene.title || t("My own scene") })} onClick={() => setRemoving(scene)}>
                    <Trash2 aria-hidden="true" className="size-[1.125rem]" />
                  </IconButton>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <Dialog
        open={removing !== null}
        onClose={() => setRemoving(null)}
        title={t("Delete this scene?")}
        footer={
          <>
            <Button variant="secondary" onClick={() => setRemoving(null)}>
              {t("Keep it")}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (removing) removeScene(removing.id);
                setRemoving(null);
              }}
            >
              {t("Delete it")}
            </Button>
          </>
        }
      >
        <p>
          {t("“{title}” will be removed from this device. Conversations you’ve already had with it are kept.", {
            title: removing?.title || t("My own scene"),
          })}
        </p>
      </Dialog>
    </div>
  );
}

function SceneTile({
  href,
  scenario,
  title,
  detail,
  meta,
  chosen,
}: {
  href: string;
  scenario: Pick<Scenario, "id" | "channel" | "role">;
  title: string;
  detail: string;
  meta: string;
  chosen?: boolean;
}) {
  return (
    <Link
      href={href}
      className="group flex h-full flex-row items-center gap-5 rounded-t-[8rem] rounded-b-card @max-2xs:flex-col @max-2xs:items-stretch @max-2xs:gap-3 sm:flex-col sm:items-stretch sm:gap-0"
    >
      <SceneArt
        scenario={scenario}
        className="h-22 w-36 shrink-0 transition-[filter] duration-200 group-hover:brightness-95 @max-xs:h-15 @max-xs:w-25 @max-2xs:aspect-[5/3] @max-2xs:h-auto @max-2xs:w-full sm:aspect-[5/3] sm:h-auto sm:w-full"
      />
      <span className="flex min-w-0 flex-1 flex-col py-1 sm:pt-5">
        <span className="block break-words font-display text-xl font-semibold leading-snug [hyphenate-limit-chars:10_4_4] group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4 sm:text-2xl">
          {title}
        </span>
        <span className="mt-1.5 block text-[0.9375rem] leading-snug text-ink-soft sm:text-base">{detail}</span>
        <span className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-faint">
          {meta}
          {chosen ? <Tag tone="sea">{t("On your list")}</Tag> : null}
        </span>
      </span>
    </Link>
  );
}

/** Which partner scenes will use right now, and why, in one plain line. */
function usePartnerLine(): string | null {
  const scriptedOnly = useData((d) => d.settings.partner.scriptedOnly);
  const aiConsent = useConsent("ai");
  const adult = useData((d) => d.profile.ageGroup === "adult");
  const online = useOnline();
  const [ai, setAi] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchStatus().then((s) => {
      if (!cancelled) setAi(s.ai);
    });
    return () => {
      cancelled = true;
    };
  }, [online]);

  if (!online) return t("You’re offline, so scenes use the scripted partner. It works without a connection.");
  if (!adult) return t("Scenes follow a script and send nothing anywhere.");
  if (ai === null) return null;
  if (!ai) return t("Scenes follow a script and send nothing anywhere. The AI partner isn’t set up on this copy of the app.");
  if (scriptedOnly) return t("You’ve chosen the scripted partner only. You can change that in Settings.");
  if (aiConsent) return t("The AI partner is on, so it responds to what you actually say.");
  return t("Scenes use the scripted partner until you switch on the AI partner. You’ll be asked before a conversation starts.");
}
