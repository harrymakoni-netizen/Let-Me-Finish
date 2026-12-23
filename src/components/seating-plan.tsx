import type { ReactNode } from "react";
import type { Scenario } from "@/lib/content/scenarios";
import { cx } from "@/lib/util";

/**
 * A little seating plan for each scene, drawn from above. The solid dot is
 * you; hollow dots are the other people in the room.
 */

const You = ({ x, y, r = 8 }: { x: number; y: number; r?: number }) => <circle cx={x} cy={y} r={r} fill="var(--iris)" />;
const Them = ({ x, y, r = 8 }: { x: number; y: number; r?: number }) => (
  <circle cx={x} cy={y} r={r - 1} fill="none" stroke="var(--ink)" strokeWidth="2" />
);
/** Furniture: present, but quieter than the people. */
const Table = (p: { x: number; y: number; w: number; h: number; r?: number }) => (
  <rect x={p.x} y={p.y} width={p.w} height={p.h} rx={p.r ?? 4} fill="var(--ink)" opacity="0.13" />
);
const PhoneLine = () => (
  <path d="M46 56 C 62 22, 98 22, 114 56" fill="none" stroke="var(--ink)" strokeWidth="2" strokeDasharray="1 6" strokeLinecap="round" />
);

function row(n: number, y: number, x0: number, gap: number, skip?: number) {
  return Array.from({ length: n }, (_, i) => (i === skip ? null : <Them key={`${y}-${i}`} x={x0 + i * gap} y={y} r={5.5} />));
}

const PLANS: Record<string, ReactNode> = {
  "coffee-order": (
    <>
      <Table x={26} y={43} w={108} h={14} />
      <circle cx="112" cy="50" r="3.5" fill="none" stroke="var(--ink)" strokeWidth="1.5" />
      <Them x={80} y={25} />
      <You x={80} y={77} />
    </>
  ),
  "job-interview": (
    <>
      <Table x={62} y={24} w={36} h={52} />
      <You x={42} y={50} />
      <Them x={118} y={50} />
    </>
  ),
  "phone-appointment": (
    <>
      <PhoneLine />
      <Table x={98} y={72} w={32} h={8} />
      <You x={46} y={62} />
      <Them x={114} y={62} />
    </>
  ),
  "customer-service-call": (
    <>
      <PhoneLine />
      <You x={46} y={62} />
      <Them x={114} y={62} />
      <Them x={134} y={62} r={5.5} />
      <Them x={148} y={62} r={5.5} />
    </>
  ),
  "incoming-call": (
    <>
      <PhoneLine />
      <circle cx="46" cy="62" r="15" fill="none" stroke="var(--iris)" strokeWidth="1.5" opacity="0.7" />
      <circle cx="46" cy="62" r="22" fill="none" stroke="var(--iris)" strokeWidth="1.5" opacity="0.35" />
      <You x={46} y={62} />
      <Them x={114} y={62} />
    </>
  ),
  "friend-catchup": (
    <>
      <Table x={48} y={62} w={64} h={9} />
      <You x={67} y={48} />
      <Them x={93} y={48} />
    </>
  ),
  "seminar-question": (
    <>
      <Them x={80} y={18} />
      {row(6, 46, 35, 18)}
      {row(6, 64, 35, 18, 3)}
      {row(6, 82, 35, 18)}
      <You x={89} y={64} />
    </>
  ),
  "team-meeting": (
    <>
      <Table x={44} y={34} w={72} h={32} r={16} />
      {row(3, 22, 60, 20)}
      <Them x={128} y={50} />
      <Them x={60} y={78} r={5.5} />
      <Them x={100} y={78} r={5.5} />
      <You x={80} y={79} />
    </>
  ),
  introductions: (
    <>
      <Them x={26} y={28} r={5.5} />
      <Them x={40} y={20} r={5.5} />
      <Them x={42} y={36} r={5.5} />
      <Them x={128} y={74} r={5.5} />
      <Them x={138} y={60} r={5.5} />
      <You x={70} y={54} />
      <Them x={94} y={50} />
    </>
  ),
  "presentation-qa": (
    <>
      <Table x={54} y={12} w={52} h={6} r={3} />
      <You x={80} y={34} />
      {row(5, 62, 48, 16)}
      {row(6, 80, 40, 16)}
    </>
  ),
  "disclosure-manager": (
    <>
      <circle cx="80" cy="50" r="15" fill="var(--ink)" opacity="0.13" />
      <You x={52} y={62} />
      <Them x={108} y={38} />
    </>
  ),
};

const PHONE = PLANS["phone-appointment"];
const FACE_TO_FACE = (
  <>
    <You x={64} y={50} />
    <Them x={96} y={50} />
  </>
);

/** Calls, study and work, and everyday places each have their own ground colour. */
function tint(scenario: Pick<Scenario, "channel" | "role">) {
  if (scenario.channel === "phone") return "bg-azure-wash";
  if (scenario.role === "recruiter" || scenario.role === "lecturer" || scenario.role === "colleague") return "bg-iris-wash";
  return "bg-orchid-wash";
}

export function SeatingPlan({
  scenario,
  className,
}: {
  scenario: Pick<Scenario, "id" | "channel" | "role">;
  className?: string;
}) {
  return (
    <span aria-hidden="true" className={cx("block overflow-hidden rounded-field", tint(scenario), className)}>
      <svg viewBox="0 0 160 100" className="size-full">
        {PLANS[scenario.id] ?? (scenario.channel === "phone" ? PHONE : FACE_TO_FACE)}
      </svg>
    </span>
  );
}
