"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { SeatingPlan } from "@/components/seating-plan";
import { Button, ButtonLink, IconButton } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Segmented } from "@/components/ui/form";
import { PageHeader, SectionTitle } from "@/components/ui/layout";
import { CUSTOM_SCENARIO_ID, getScenario, scenariosFor, type Scenario } from "@/lib/content/scenarios";
import { sessionRecord } from "@/lib/conversation/launch";
import { fetchStatus } from "@/lib/conversation/partner-client";
import { useApp, useConsent, useData, useOnline, useTx } from "@/lib/hooks";
import type { SavedScene } from "@/lib/types";

type Channel = "all" | Scenario["channel"];

export function ScenePicker() {
  const tx = useTx();
  const daily = useSearchParams().get("daily") ? "&daily=1" : "";
  const situations = useData((d) => d.profile.situationIds);
  const active = useData((d) => d.activeConversation);
  const scenes = useData((d) => d.scenes);
  const removeScene = useApp((s) => s.removeScene);
  const [channel, setChannel] = useState<Channel>("all");
  const [removing, setRemoving] = useState<SavedScene | null>(null);
  const partnerLine = usePartnerLine();

  const all = useMemo(() => scenariosFor(situations), [situations]);
  const shown = all.filter((s) => channel === "all" || s.channel === channel);
  const matches = (s: Scenario) => s.situations.some((id) => situations.includes(id));

  const activeTitle = active ? tx(active.custom?.title ?? getScenario(active.scenarioId)?.title ?? "Conversation") : "";
  const endActive = () => {
    const state = useApp.getState();
    const snap = state.data.activeConversation;
    if (!snap) return;
    const record = sessionRecord(snap, activeTitle, state.data);
    if (record) state.finishRoleplay(record);
    else state.saveConversation(null);
  };

  return (
    <div>
      <PageHeader title="Talk" lead="Rehearse a real conversation with a partner who waits. Your turn ends when you say it does." />

      {active ? (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-card bg-iris-wash px-5 py-4 sm:px-7">
          <p>
            <span className="block font-semibold">You’re part-way through a conversation.</span>
            <span className="text-ink-soft">{activeTitle}</span>
          </p>
          <div className="flex flex-wrap gap-2">
            <ButtonLink href="/talk/session?resume=1" size="sm">
              Carry on
            </ButtonLink>
            <Button size="sm" variant="secondary" onClick={endActive}>
              End it
            </Button>
          </div>
        </div>
      ) : null}

      <section aria-labelledby="scenes-title">
        <h2 id="scenes-title" className="sr-only">
          Scenes
        </h2>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <Segmented<Channel>
            legend="Which scenes"
            hideLegend
            options={[
              { id: "all", label: "All" },
              { id: "in_person", label: "Face to face" },
              { id: "phone", label: "On the phone" },
            ]}
            value={channel}
            onChange={setChannel}
          />
          <p aria-hidden="true" className="flex items-center gap-4 text-[0.9375rem] text-ink-soft">
            <span className="inline-flex items-center gap-2">
              <span className="size-3 rounded-full bg-iris" /> You
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="size-3 rounded-full border-2 border-ink" /> Them
            </span>
          </p>
        </div>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((s) => (
            <li key={s.id} className="@container">
              <SceneTile
                href={`/talk/session?scenario=${s.id}${daily}`}
                scenario={s}
                title={tx(s.title)}
                detail={tx(s.summary)}
                meta={`${s.channel === "phone" ? "Phone call" : "Face to face"}, about ${s.minutes} min`}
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
          detail="Describe a conversation you really have coming up, and rehearse exactly that."
          action={
            <ButtonLink href="/talk/scene" variant="secondary" icon={<Plus aria-hidden="true" className="size-5" />}>
              Write a scene
            </ButtonLink>
          }
        >
          Your own scenes
        </SectionTitle>
        {scenes.length ? (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {scenes.map((scene) => (
              <li key={scene.id} className="@container relative">
                <SceneTile
                  href={`/talk/session?scene=${scene.id}${daily}`}
                  scenario={{ id: CUSTOM_SCENARIO_ID, channel: scene.channel, role: "stranger" }}
                  title={scene.title || "My own scene"}
                  detail={`With ${scene.partner}`}
                  meta={scene.channel === "phone" ? "Phone call" : "Face to face"}
                />
                <div className="absolute bottom-3 right-3 flex">
                  <Link
                    href={`/talk/scene?id=${scene.id}`}
                    aria-label={`Edit ${scene.title || "scene"}`}
                    title="Edit"
                    className="inline-flex size-12 items-center justify-center rounded-full text-ink-soft hover:bg-sunk hover:text-ink"
                  >
                    <Pencil aria-hidden="true" className="size-[1.125rem]" />
                  </Link>
                  <IconButton label={`Delete ${scene.title || "scene"}`} onClick={() => setRemoving(scene)}>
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
        title="Delete this scene?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRemoving(null)}>
              Keep it
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (removing) removeScene(removing.id);
                setRemoving(null);
              }}
            >
              Delete it
            </Button>
          </>
        }
      >
        <p>“{removing?.title}” will be removed from this device. Conversations you’ve already had with it are kept.</p>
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
      className="group flex h-full flex-row gap-4 rounded-card bg-surface p-3 transition-shadow duration-200 hover:shadow-lift @max-2xs:flex-col @max-2xs:gap-1 sm:flex-col sm:gap-0"
    >
      <SeatingPlan scenario={scenario} className="h-24 w-28 shrink-0 self-start @max-2xs:w-full sm:h-44 sm:w-full" />
      <span className="flex min-w-0 flex-1 flex-col py-1 pr-2 sm:px-3 sm:pb-3 sm:pt-5">
        <span className="block break-words font-display text-lg font-semibold leading-snug sm:text-xl">{title}</span>
        <span className="mt-1.5 block flex-1 text-[0.9375rem] leading-snug text-ink-soft">{detail}</span>
        <span className="mt-3 block text-sm text-ink-faint">
          {meta}
          {chosen ? <span className="font-semibold text-iris">. On your list</span> : null}
        </span>
      </span>
    </Link>
  );
}

/** Which partner scenes will use right now, and why, in one plain line. */
function usePartnerLine(): string | null {
  const scriptedOnly = useData((d) => d.settings.partner.scriptedOnly);
  const aiConsent = useConsent("ai");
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

  if (!online) return "You’re offline, so scenes use the scripted partner. It works without a connection.";
  if (ai === null) return null;
  if (!ai) return "Scenes follow a script and send nothing anywhere. The AI partner isn’t set up on this copy of the app.";
  if (scriptedOnly) return "You’ve chosen the scripted partner only. You can change that in Settings.";
  if (aiConsent) return "The AI partner is on, so it responds to what you actually say.";
  return "Scenes use the scripted partner until you switch on the AI partner. You’ll be asked before a conversation starts.";
}
