import type { ReactNode } from "react";
import type { Scenario } from "@/lib/content/scenarios";
import { cx } from "@/lib/util";

/**
 * A half-round window onto each scene, in the shape of the arc in our mark.
 * Whatever is pink is you, or yours; green belongs to everyone else.
 *
 * Everything stands on the floor at y=120, inside an arch 200 wide whose round
 * top is centred on (100, 100), so nothing is cut off at any size.
 */

const YOU = "var(--art-you)";
const THEM = "var(--art-them)";
const PAPER = "var(--art-paper)";
const QUIET = { fill: "var(--art-ink)", opacity: 0.14 } as const;
const line = (stroke: string, width = 5) => ({
  fill: "none",
  stroke,
  strokeWidth: width,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
});

/** Someone, from the shoulders up. */
const Person = ({ x, y = 120, s = 1, fill }: { x: number; y?: number; s?: number; fill: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill}>
    <circle cx="0" cy="-50" r="13" />
    <path d="M-23 0V-9A23 23 0 0 1 23 -9V0Z" />
  </g>
);

/** A chair, side on. `flip` turns it to face left. */
const Chair = ({ x, fill, flip }: { x: number; fill: string; flip?: boolean }) => (
  <g transform={`translate(${x} 120) scale(${flip ? -1 : 1} 1)`}>
    <path d="M-17 -72L-12 -34H16V0M-12 -34V0" {...line(fill, 7)} strokeLinecap="butt" />
    <path d="M-19 -76L-14 -36" {...line(fill, 11)} />
  </g>
);

const Mug = ({ x, y, fill, flip }: { x: number; y: number; fill: string; flip?: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}>
    <path d="M15 -28H20A8 8 0 0 1 20 -10H14" {...line(fill, 5)} />
    <path d="M-17 -34H17V-12A12 12 0 0 1 5 0H-5A12 12 0 0 1 -17 -12Z" fill={fill} />
  </g>
);

const Steam = ({ x, y }: { x: number; y: number }) => (
  <path d={`M${x - 6} ${y}c-5 -6 5 -10 0 -17M${x + 6} ${y}c-5 -6 5 -10 0 -17`} {...line(THEM, 3)} opacity="0.55" />
);

/** An old-fashioned handset: an arc with something at each end. */
const Handset = ({ x, y, s = 1, fill, turn = 0 }: { x: number; y: number; s?: number; fill: string; turn?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`} fill={fill}>
    <path d="M-44 14C-44 -14 -24 -28 0 -28S44 -14 44 14C44 20 40 22 35 22H25C19 22 16 19 16 13V7C16 3 9 1 0 1S-16 3 -16 7V13C-16 19 -19 22 -25 22H-35C-40 22 -44 20 -44 14Z" />
  </g>
);

const Mobile = ({ x, y, fill, screen }: { x: number; y: number; fill: string; screen: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x="-20" y="-72" width="40" height="72" rx="8" fill={fill} />
    <rect x="-14" y="-62" width="28" height="46" rx="2" fill={screen} />
    <circle cx="0" cy="-8" r="3" fill={screen} />
  </g>
);

function heads(n: number, y: number, r: number, gap: number, you?: number) {
  const x0 = 100 - ((n - 1) * gap) / 2;
  return Array.from({ length: n }, (_, i) => (
    <Person key={`${y}-${i}`} x={x0 + i * gap} y={y} s={r} fill={i === you ? YOU : THEM} />
  ));
}

const ART: Record<string, ReactNode> = {
  "coffee-order": (
    <>
      <rect x="0" y="100" width="200" height="20" fill={THEM} />
      <rect x="128" y="62" width="30" height="38" rx="4" {...QUIET} />
      <rect x="133" y="67" width="20" height="10" rx="2" fill={THEM} />
      <Mug x={78} y={100} fill={YOU} />
      <Steam x={76} y={58} />
    </>
  ),
  "job-interview": (
    <>
      <Chair x={58} fill={YOU} />
      <Chair x={142} fill={THEM} flip />
      <path d="M84 62H116M100 62V120" {...line("var(--art-ink)", 6)} opacity="0.2" />
      <rect x="92" y="48" width="16" height="11" rx="2" fill={THEM} />
    </>
  ),
  "phone-appointment": (
    <>
      <rect x="104" y="46" width="56" height="74" rx="4" fill={THEM} />
      <path d="M104 64H160" stroke={PAPER} strokeWidth="3" />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
        <circle key={i} cx={117 + (i % 3) * 15} cy={77 + Math.floor(i / 3) * 14} r="3.5" fill={i === 4 ? YOU : PAPER} />
      ))}
      <Handset x={62} y={98} s={0.8} fill={YOU} />
      <path d="M36 120C20 116 24 108 14 110" {...line(YOU, 3)} opacity="0.6" />
    </>
  ),
  "customer-service-call": (
    <>
      <path d="M96 92V74A34 34 0 0 1 164 74V92" {...line(THEM, 7)} />
      <rect x="87" y="78" width="18" height="30" rx="8" fill={THEM} />
      <rect x="155" y="78" width="18" height="30" rx="8" fill={THEM} />
      <path d="M164 108C164 118 150 118 138 116" {...line(THEM, 4)} />
      <circle cx="136" cy="116" r="4" fill={THEM} />
      <Mobile x={56} y={120} fill={YOU} screen={PAPER} />
    </>
  ),
  "incoming-call": (
    <>
      <Mobile x={100} y={120} fill={YOU} screen={PAPER} />
      <path d="M66 60A40 40 0 0 0 66 108M134 60A40 40 0 0 1 134 108" {...line(THEM, 5)} />
      <path d="M48 50A60 60 0 0 0 48 118M152 50A60 60 0 0 1 152 118" {...line(THEM, 5)} opacity="0.4" />
    </>
  ),
  "friend-catchup": (
    <>
      <path d="M44 84H156" {...line(THEM, 7)} />
      <path d="M100 84V120M80 120H120" {...line(THEM, 6)} />
      <Mug x={76} y={80} fill={YOU} flip />
      <Mug x={124} y={80} fill={THEM} />
      <Steam x={78} y={40} />
      <Steam x={122} y={40} />
    </>
  ),
  "seminar-question": (
    <>
      <rect x="66" y="22" width="68" height="36" rx="3" {...QUIET} />
      <g opacity="0.45">{heads(5, 104, 0.6, 30)}</g>
      {heads(4, 128, 0.78, 40, 2)}
      {/* Your hand, up. */}
      <path d="M130 122L139 70" {...line(YOU, 9)} />
      <circle cx="139.5" cy="66" r="6.5" fill={YOU} />
    </>
  ),
  "team-meeting": (
    <>
      {heads(4, 98, 0.78, 38)}
      <ellipse cx="100" cy="98" rx="82" ry="13" fill={PAPER} />
      <ellipse cx="100" cy="98" rx="82" ry="13" {...QUIET} />
      <Person x={100} y={134} s={0.98} fill={YOU} />
    </>
  ),
  introductions: (
    <>
      <path d="M78 16L100 56L122 16" {...line(THEM, 6)} />
      <rect x="56" y="52" width="88" height="58" rx="8" fill={YOU} />
      <rect x="92" y="58" width="16" height="4" rx="2" fill={PAPER} />
      <rect x="64" y="70" width="72" height="32" rx="3" fill={PAPER} />
      <path d="M76 90C82 78 86 94 92 86S102 82 106 88S116 90 124 84" {...line(THEM, 4)} />
    </>
  ),
  "presentation-qa": (
    <>
      <rect x="86" y="20" width="68" height="46" rx="4" fill={THEM} />
      <path d="M99 55V46M113 55V37M127 55V42M141 55V31" {...line(PAPER, 6)} strokeLinecap="butt" />
      <Person x={48} y={98} fill={YOU} />
      <path d="M22 84H74L68 120H28Z" fill={THEM} />
      <g opacity="0.45">
        {[104, 128, 152].map((x) => (
          <Person key={x} x={x} y={128} s={0.62} fill={THEM} />
        ))}
      </g>
    </>
  ),
  "disclosure-manager": (
    <>
      <path d="M92 120V30H152V120" {...line(THEM, 6)} strokeLinecap="butt" />
      <path d="M149 33L118 42V120H149Z" fill={THEM} />
      <circle cx="125" cy="80" r="3.5" fill={PAPER} />
      <Person x={58} s={1.05} fill={YOU} />
    </>
  ),
};

const PHONE = (
  <>
    <Handset x={62} y={96} s={0.78} fill={YOU} />
    <Handset x={140} y={96} s={0.78} fill={THEM} />
    <path d="M72 60C80 44 122 44 130 60" {...line("var(--art-ink)", 4)} strokeDasharray="1 9" opacity="0.5" />
  </>
);
const FACE_TO_FACE = (
  <>
    <Person x={70} s={1.15} fill={YOU} />
    <Person x={130} s={1.15} fill={THEM} />
  </>
);

/** Calls, study and work, and everyday places each have their own light. */
function tint(scenario: Pick<Scenario, "channel" | "role">) {
  if (scenario.channel === "phone") return "bg-(--art-phone)";
  if (scenario.role === "recruiter" || scenario.role === "lecturer" || scenario.role === "colleague") return "bg-(--art-work)";
  return "bg-(--art-everyday)";
}

export function SceneArt({ scenario, className }: { scenario: Pick<Scenario, "id" | "channel" | "role">; className?: string }) {
  return (
    <span aria-hidden="true" className={cx("block overflow-hidden rounded-t-full rounded-b-md", tint(scenario), className)}>
      <svg viewBox="0 0 200 120" preserveAspectRatio="xMidYMax meet" className="size-full">
        {ART[scenario.id] ?? (scenario.channel === "phone" ? PHONE : FACE_TO_FACE)}
      </svg>
    </span>
  );
}
