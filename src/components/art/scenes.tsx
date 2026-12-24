import type { ReactNode } from "react";
import { ARC } from "../brand";
import { Chair, Child, Handset, Mobile, Mug, Person, QUIET, Steam, Bubble, INK, PAPER, THEM, YOU, heads, line } from "./parts";

/** Pictures for the conversations of adults and teenagers, by scene. */
export const SCENES: Record<string, ReactNode> = {
  // Who the app is for
  "for-child": (
    <>
      <Person x={124} s={1.35} fill={THEM} />
      <Child x={72} s={1.05} fill={YOU} />
    </>
  ),
  "for-teen": (
    <>
      <Person x={100} s={1.35} fill={YOU} />
      <path d="M79 55A21 21 0 0 1 121 55" {...line(THEM, 6)} />
      <rect x="72" y="47" width="12" height="20" rx="6" fill={THEM} />
      <rect x="116" y="47" width="12" height="20" rx="6" fill={THEM} />
      <path d="M86 84V120M114 84V120" {...line(THEM, 7)} strokeLinecap="butt" />
    </>
  ),
  "for-adult": (
    <>
      <Person x={82} s={1.25} fill={YOU} />
      <rect x="112" y="76" width="52" height="34" rx="4" fill={THEM} />
      <circle cx="138" cy="93" r="4" fill={PAPER} />
      <path d="M44 116H176" {...line(THEM, 8)} />
    </>
  ),

  // Our own mark: somebody waiting, and you.
  "first-hello": (
    <g transform="translate(35 32) scale(1.2)">
      <path d={ARC} fill={THEM} />
      <circle cx="54" cy="56" r="14.5" fill={YOU} />
    </g>
  ),

  // Everyday, work and study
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
      <path d="M84 62H116M100 62V120" {...line(INK, 6)} opacity="0.2" />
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

  // Teenagers
  "saturday-job": (
    <>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path key={i} d={`M${40 + i * 20} 30H${60 + i * 20}V50A10 10 0 0 1 ${40 + i * 20} 50Z`} fill={i % 2 ? PAPER : THEM} />
      ))}
      <path d="M44 62V120M156 62V120" {...line(THEM, 5)} strokeLinecap="butt" />
      <Person x={78} s={0.9} fill={YOU} />
      <Person x={124} s={0.9} fill={THEM} />
    </>
  ),
  "class-question": (
    <>
      <rect x="52" y="18" width="96" height="42" rx="4" fill={THEM} />
      <path d="M93 32A7.5 7.5 0 1 1 103 39C100 40.5 100 42 100 45" {...line(PAPER, 4.5)} />
      <circle cx="100" cy="52.5" r="2.8" fill={PAPER} />
      <g opacity="0.45">{heads(4, 106, 0.6, 38)}</g>
      {heads(3, 130, 0.85, 54, 1)}
      <path d="M118 122L128 74" {...line(YOU, 9)} />
      <circle cx="128.5" cy="70" r="6.5" fill={YOU} />
    </>
  ),
  "tell-teacher": (
    <>
      <Person x={136} y={92} s={0.95} fill={THEM} />
      <path d="M92 92H180" {...line(THEM, 8)} />
      <path d="M102 92V120M170 92V120" {...line(THEM, 6)} strokeLinecap="butt" />
      <path d="M98 84H118M100 76H116" {...line(PAPER, 6)} />
      <Person x={54} s={1.1} fill={YOU} />
    </>
  ),
  "group-project": (
    <>
      <g transform="rotate(-3 100 80)">
        <rect x="42" y="38" width="116" height="78" rx="5" fill={PAPER} />
        <rect x="54" y="50" width="28" height="26" rx="2" fill={THEM} />
        <rect x="90" y="48" width="28" height="26" rx="2" fill={YOU} />
        <rect x="126" y="52" width="22" height="22" rx="2" fill={THEM} opacity="0.5" />
        <path d="M56 92H98M56 104H84" {...line(INK, 4)} opacity="0.25" />
      </g>
      <path d="M118 108L150 82" {...line(YOU, 9)} />
      <path d="M118 108L110 114L114 104Z" fill={INK} />
    </>
  ),
  "a-comment": (
    <>
      <Person x={58} s={1.05} fill={YOU} />
      <Person x={148} s={1.05} fill={THEM} />
      <Bubble x={76} y={24} w={56} h={28} fill={THEM} tail="right" />
      <path d="M90 38H118" {...line(PAPER, 5)} strokeDasharray="1 13" />
    </>
  ),
};
