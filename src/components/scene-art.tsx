import type { ReactNode } from "react";
import type { Scenario } from "@/lib/content/scenarios";
import { cx } from "@/lib/util";
import { KIDS } from "./art/kids";
import { Handset, INK, Person, THEM, YOU, line } from "./art/parts";
import { SCENES } from "./art/scenes";

/** A half-round window onto each scene, in the shape of the arc in our mark. */

const PHONE = (
  <>
    <Handset x={62} y={96} s={0.78} fill={YOU} />
    <Handset x={140} y={96} s={0.78} fill={THEM} />
    <path d="M72 60C80 44 122 44 130 60" {...line(INK, 4)} strokeDasharray="1 9" opacity="0.5" />
  </>
);
const FACE_TO_FACE = (
  <>
    <Person x={70} s={1.15} fill={YOU} />
    <Person x={130} s={1.15} fill={THEM} />
  </>
);

type Light = "everyday" | "phone" | "work";
const LIGHT: Record<Light, string> = {
  everyday: "bg-(--art-everyday)",
  phone: "bg-(--art-phone)",
  work: "bg-(--art-work)",
};

/** Calls, study and work, and everyday places each have their own light. */
function lightFor(scenario: Pick<Scenario, "channel" | "role">): Light {
  if (scenario.channel === "phone") return "phone";
  return ["recruiter", "lecturer", "teacher", "colleague"].includes(scenario.role) ? "work" : "everyday";
}

function Window({ light, className, children }: { light: Light; className?: string; children: ReactNode }) {
  return (
    <span aria-hidden="true" className={cx("block overflow-hidden rounded-t-full rounded-b-md", LIGHT[light], className)}>
      <svg viewBox="0 0 200 120" preserveAspectRatio="xMidYMax meet" className="size-full">
        {children}
      </svg>
    </span>
  );
}

export function SceneArt({ scenario, className }: { scenario: Pick<Scenario, "id" | "channel" | "role">; className?: string }) {
  const art = SCENES[scenario.id] ?? KIDS[scenario.id] ?? (scenario.channel === "phone" ? PHONE : FACE_TO_FACE);
  return (
    <Window light={lightFor(scenario)} className={className}>
      {art}
    </Window>
  );
}

/** A picture that isn't of a scene: a page of a story, or a place to go. */
export function Picture({ art, light = "everyday", className }: { art: string; light?: Light; className?: string }) {
  return (
    <Window light={light} className={className}>
      {KIDS[art]}
    </Window>
  );
}

export const hasArt = (id: string): boolean => id in SCENES || id in KIDS;
