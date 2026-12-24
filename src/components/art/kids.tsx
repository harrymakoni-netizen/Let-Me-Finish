import type { ReactNode } from "react";
import { DotFace, type Mood } from "../kids/dot";
import { Ball, Bubble, Child, Handset, INK, PAPER, Person, QUIET, Shelter, Star, Stuck, THEM, YOU, heads, line } from "./parts";

/** Pictures for the part of the app made for children. */

const DotHere = ({ x, y, s, mood }: { x: number; y: number; s: number; mood: Mood }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <DotFace mood={mood} />
  </g>
);

const Balloon = ({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) => (
  <g>
    <path d={`M${x} ${y + r * 1.15}Q${(x + 100) / 2 + 6} 96 100 120`} {...line(INK, 2)} opacity="0.4" />
    <ellipse cx={x} cy={y} rx={r * 0.88} ry={r * 1.06} fill={fill} />
    <path d={`M${x - 4} ${y + r * 1.2}L${x} ${y + r}L${x + 4} ${y + r * 1.2}Z`} fill={fill} />
  </g>
);

const Book = (
  <>
    <path d="M100 118C80 104 54 102 28 108V86C54 80 80 84 100 98C120 84 146 80 172 86V108C146 102 120 104 100 118Z" fill={THEM} />
    <path d="M100 106C82 92 58 90 36 94V78C58 74 82 78 100 92C118 78 142 74 164 78V94C142 90 118 92 100 106Z" fill={PAPER} />
    <path d="M100 92V106" {...line(INK, 2)} opacity="0.3" />
  </>
);

export const KIDS: Record<string, ReactNode> = {
  // Where to go
  "kids-talk": (
    <>
      <Child x={62} s={1.05} fill={YOU} />
      <Child x={140} s={1.05} fill={THEM} />
      <Bubble x={64} y={20} w={42} h={26} fill={YOU} />
      <Bubble x={110} y={28} w={36} h={22} fill={THEM} tail="right" />
    </>
  ),
  "kids-play": (
    <>
      <rect x="44" y="78" width="42" height="42" rx="6" fill={THEM} />
      <rect x="92" y="78" width="42" height="42" rx="6" fill={PAPER} />
      <rect x="66" y="34" width="42" height="42" rx="6" fill={YOU} />
      <Star x={87} y={55} r={11} fill={PAPER} />
      <circle cx="65" cy="99" r="10" fill={PAPER} />
      <path d="M103 109L113 89L123 109Z" fill={THEM} />
      <Ball x={156} y={106} r={14} fill={YOU} seam={PAPER} />
    </>
  ),
  "kids-stories": (
    <>
      {Book}
      <Star x={100} y={50} r={18} fill={YOU} />
      <circle cx="62" cy="58" r="5" fill={THEM} />
      <circle cx="140" cy="52" r="6" fill={THEM} />
      <circle cx="126" cy="28" r="3.5" fill={THEM} />
      <circle cx="74" cy="30" r="3.5" fill={THEM} />
    </>
  ),

  // Conversations
  "playground-hello": (
    <>
      <path d="M48 32H152M48 32L34 120M152 32L166 120" {...line(THEM, 6)} />
      <Child x={126} y={102} s={0.92} fill={THEM} />
      <path d="M110 32V96M142 32V96M62 32V92M92 32V92" {...line(INK, 2.5)} opacity="0.45" />
      <path d="M106 100H146" {...line(THEM, 7)} />
      <path d="M58 94H96" {...line(YOU, 8)} />
    </>
  ),
  "name-call": (
    <>
      <rect x="58" y="32" width="84" height="88" rx="7" fill={PAPER} />
      <rect x="84" y="24" width="32" height="15" rx="5" fill={THEM} />
      <path d="M70 58L75 63L83 53M70 77L75 82L83 72" {...line(THEM, 4)} />
      <path d="M94 58H128M94 77H122" {...line(INK, 5)} opacity="0.25" />
      <rect x="64" y="89" width="72" height="18" rx="9" fill={YOU} />
      <path d="M94 98H124" {...line(PAPER, 5)} />
      <circle cx="77" cy="98" r="4.5" fill={PAPER} />
    </>
  ),
  "ask-for-help": (
    <>
      <Child x={72} y={98} s={1.05} fill={YOU} />
      <path d="M87 92L98 46" {...line(YOU, 8)} />
      <circle cx="98.5" cy="42" r="6" fill={YOU} />
      <path d="M30 100H122" {...line(THEM, 8)} />
      <path d="M40 100V120M112 100V120" {...line(THEM, 6)} strokeLinecap="butt" />
      <path d="M50 96L56 86H84L82 96Z" fill={PAPER} />
      <Person x={154} s={1.2} fill={THEM} />
    </>
  ),
  "show-and-tell": (
    <>
      <path d="M86 104L72 58M114 104L128 58" {...line(YOU, 8)} />
      <Child x={100} s={1.05} fill={YOU} />
      <Star x={100} y={42} r={19} fill={THEM} />
      <g opacity="0.45">
        {[34, 62, 138, 166].map((x) => (
          <Child key={x} x={x} y={126} s={0.62} fill={THEM} />
        ))}
      </g>
    </>
  ),
  "join-a-game": (
    <>
      <g transform="rotate(-4 100 78)">
        <path d="M38 44L70 36L100 44L130 36L162 44V116L130 108L100 116L70 108L38 116Z" fill={PAPER} />
        <path d="M70 36V108M100 44V116M130 36V108" {...line(INK, 1.5)} opacity="0.18" />
        <path d="M52 98C62 74 82 104 98 82S124 66 136 66" {...line(YOU, 5)} strokeDasharray="1 11" />
        <path d="M137 54L149 66M149 54L137 66" {...line(THEM, 6)} />
        <circle cx="52" cy="99" r="6" fill={YOU} />
        <path d="M56 58L66 44L76 58Z" fill={THEM} opacity="0.5" />
      </g>
    </>
  ),
  "ice-cream": (
    <>
      <path d="M78 66H122L100 118Z" fill={THEM} />
      <path d="M88 70L104 106M112 70L96 106" {...line(PAPER, 2)} opacity="0.55" />
      <circle cx="87" cy="58" r="16" fill={YOU} />
      <circle cx="113" cy="58" r="16" fill={PAPER} />
      <circle cx="100" cy="38" r="17" fill={YOU} />
      <path d="M93 34L96 29M103 40L108 37M101 26L104 31" {...line(PAPER, 2.5)} />
    </>
  ),
  "phone-grandpa": (
    <>
      <path d="M108 120V76L141 48L174 76V120Z" fill={THEM} />
      <path d="M156 62V44" {...line(THEM, 9)} strokeLinecap="butt" />
      <rect x="134" y="92" width="15" height="28" rx="2" fill={PAPER} />
      <rect x="116" y="82" width="12" height="12" rx="2" fill={PAPER} />
      <rect x="155" y="82" width="12" height="12" rx="2" fill={PAPER} />
      <Handset x={58} y={98} s={0.78} fill={YOU} />
      <path d="M66 60C76 34 104 28 124 46" {...line(INK, 4)} strokeDasharray="1 9" opacity="0.5" />
    </>
  ),
  "party-invite": (
    <>
      <Balloon x={62} y={60} r={19} fill={THEM} />
      <Balloon x={138} y={60} r={19} fill={THEM} />
      <Balloon x={100} y={44} r={24} fill={YOU} />
      <Star x={100} y={43} r={9} fill={PAPER} />
    </>
  ),
  "tell-a-friend": (
    <>
      <Child x={66} y={106} s={1.05} fill={YOU} />
      <Child x={136} y={106} s={1.05} fill={THEM} />
      <path d="M26 110H174" {...line(THEM, 8)} />
      <Bubble x={58} y={14} w={72} h={28} fill={YOU} />
      <Stuck x={72} y={28} fill={PAPER} />
    </>
  ),
  "tell-a-grown-up": (
    <>
      <Person x={124} s={1.5} fill={THEM} />
      <Child x={72} s={1.05} fill={YOU} />
      <path d="M104 82C80 74 52 84 48 110" {...line(THEM, 10)} />
    </>
  ),

  // Games
  "game-story": (
    <>
      {Book}
      {/* A dragon, who lives in a shoe. */}
      <path d="M116 78V52H132V64C140 66 150 66 152 78Z" fill={THEM} />
      <path d="M120 48C112 30 96 36 92 26C104 28 110 18 120 24C128 28 130 40 128 48Z" fill={YOU} />
      <circle cx="117" cy="31" r="2.2" fill={PAPER} />
      <path d="M86 28C78 26 72 30 68 26M86 34C80 36 76 34 72 38" {...line(YOU, 3)} />
      <Star x={58} y={56} r={9} fill={THEM} />
    </>
  ),
  "game-rather": (
    <>
      <path d="M100 32V120" {...line(THEM, 8)} />
      <path d="M94 40H56L42 54L56 68H94Z" fill={YOU} />
      <path d="M106 72H144L158 86L144 100H106Z" fill={THEM} />
      <path d="M62 54H82" {...line(PAPER, 5)} />
      <path d="M118 86H138" {...line(PAPER, 5)} />
    </>
  ),
  "game-alien": (
    <>
      <path d="M88 84L70 120H152L134 84Z" fill={PAPER} opacity="0.6" />
      <path d="M83 66A28 28 0 0 1 139 66Z" fill={PAPER} />
      <path d="M102 44L97 33M120 44L125 33" {...line(THEM, 3)} />
      <circle cx="96" cy="31" r="3" fill={THEM} />
      <circle cx="126" cy="31" r="3" fill={THEM} />
      <path d="M96 66A15 17 0 0 1 126 66Z" fill={THEM} />
      <circle cx="105" cy="57" r="3.6" fill={PAPER} />
      <circle cx="117" cy="57" r="3.6" fill={PAPER} />
      <ellipse cx="111" cy="74" rx="54" ry="13" fill={THEM} />
      {[76, 99, 123, 146].map((x) => (
        <circle key={x} cx={x} cy={76} r="3.4" fill={PAPER} />
      ))}
      <Child x={40} s={0.92} fill={YOU} />
    </>
  ),

  // What is stammering?
  hello: (
    <>
      <Shelter x={100} y={86} s={0.95} />
      <DotHere x={100} y={84} s={0.98} mood="hello" />
    </>
  ),
  sounds: (
    <>
      <Stuck x={66} y={42} fill={YOU} />
      <path d="M97 42h34" {...line(YOU, 8)} />
      <path d="M56 71H144" {...line(YOU, 11)} />
      <circle cx="56" cy="101" r="6" fill={YOU} />
      <path d="M74 101H112" {...line(INK, 3)} strokeDasharray="1 9" opacity="0.45" />
      <path d="M126 101H152" {...line(YOU, 8)} />
    </>
  ),
  "nobodys-fault": (
    <>
      <Shelter x={100} y={92} s={1.42} />
      <Person x={64} s={1} fill={THEM} />
      <Person x={138} s={1} fill={THEM} />
      <Child x={101} s={0.9} fill={YOU} />
    </>
  ),
  "lots-of-people": (
    <>
      <g opacity="0.4">{heads(4, 66, 0.52, 34)}</g>
      <g opacity="0.7">{heads(3, 92, 0.68, 46, 2)}</g>
      {heads(4, 126, 0.85, 46, 1)}
    </>
  ),
  "what-you-say": (
    <>
      <Child x={56} s={1.08} fill={YOU} />
      <Bubble x={68} y={20} w={92} h={56} fill={PAPER} />
      <Star x={114} y={48} r={18} fill={YOU} />
    </>
  ),

  // Everyone gets a turn
  catch: (
    <>
      <Child x={46} s={1.05} fill={YOU} />
      <Child x={154} s={1.05} fill={THEM} />
      <path d="M68 70C84 40 116 40 132 70" {...line(INK, 3)} strokeDasharray="1 9" opacity="0.45" />
      <Ball x={100} y={46} r={13} fill={PAPER} seam={THEM} />
    </>
  ),
  "your-ball": (
    <>
      <path d="M84 104L80 66M116 104L120 66" {...line(YOU, 8)} />
      <Child x={100} s={1.1} fill={YOU} />
      <Ball x={100} y={38} r={20} fill={PAPER} seam={THEM} />
    </>
  ),
  "jump-in": (
    <>
      <Child x={52} s={1.05} fill={YOU} />
      <Child x={150} s={1.05} fill={THEM} />
      <Bubble x={42} y={24} w={66} h={30} fill={YOU} />
      <Stuck x={56} y={39} fill={PAPER} />
      <Bubble x={92} y={16} w={64} h={32} fill={THEM} tail="right" />
      <path d="M106 32H142" {...line(PAPER, 6)} />
    </>
  ),
  "please-wait": (
    <>
      <g fill={YOU}>
        <rect x="56" y="66" width="52" height="54" rx="20" />
        <rect x="56" y="36" width="11" height="48" rx="5.5" />
        <rect x="69.5" y="26" width="11" height="54" rx="5.5" />
        <rect x="83" y="28" width="11" height="52" rx="5.5" />
        <rect x="96.5" y="38" width="11" height="46" rx="5.5" />
      </g>
      <path d="M60 98L42 78" {...line(YOU, 12)} />
      <Child x={148} s={1} fill={THEM} />
    </>
  ),
  "all-turns": (
    <>
      <Child x={34} s={0.85} fill={THEM} />
      <Child x={67} y={106} s={0.85} fill={THEM} />
      <Child x={133} y={106} s={0.85} fill={THEM} />
      <Child x={166} s={0.85} fill={THEM} />
      <Child x={100} s={1} fill={YOU} />
      <Ball x={100} y={38} r={13} fill={PAPER} seam={THEM} />
    </>
  ),

  // If someone is unkind
  unkind: (
    <>
      <Child x={48} s={1} fill={YOU} />
      <Child x={128} s={0.95} fill={THEM} />
      <Child x={164} s={0.95} fill={THEM} />
      <path d="M92 20L104 28L116 16L126 27L142 20L138 34L150 42L136 48L132 62L120 52L104 58L102 46L88 42L98 34Z" fill={THEM} />
      <path d="M108 38H130" {...line(PAPER, 5)} strokeDasharray="1 10" />
    </>
  ),
  "not-okay": (
    <>
      <Shelter x={100} y={78} s={1.3} />
      <Child x={68} s={1.05} fill={YOU} />
      <DotHere x={128} y={91} s={0.84} mood="caring" />
    </>
  ),
  "your-choice": (
    <>
      <path
        d="M100 100C90 78 66 74 50 66M100 100V58M100 100C110 78 134 76 148 72"
        {...line(INK, 3)}
        strokeDasharray="1 9"
        opacity="0.45"
      />
      <Bubble x={30} y={40} w={38} h={22} fill={YOU} />
      <path d="M92 48V26H110V48Z" fill={THEM} />
      <circle cx="105" cy="38" r="2" fill={PAPER} />
      <Child x={160} y={74} s={0.62} fill={THEM} />
      <Child x={100} y={126} s={0.95} fill={YOU} />
    </>
  ),
  tell: (
    <>
      <Child x={60} s={1.05} fill={YOU} />
      <Person x={140} s={1.4} fill={THEM} />
      <Bubble x={62} y={22} w={50} h={30} fill={YOU} />
      <path d="M76 37H98" {...line(PAPER, 6)} />
    </>
  ),
  "keep-telling": (
    <>
      <Child x={34} s={0.95} fill={YOU} />
      <g opacity="0.35">
        <Person x={80} s={0.95} fill={THEM} />
        <Person x={122} s={0.95} fill={THEM} />
      </g>
      <Person x={166} s={1} fill={THEM} />
      <path d="M36 56C46 38 70 38 78 50M82 50C92 36 112 36 120 50M124 50C134 38 152 40 160 50" {...line(YOU, 4)} />
    </>
  ),

  // You can tell people
  "you-decide": (
    <>
      <path d="M100 120V28H160V120" {...line(THEM, 6)} strokeLinecap="butt" />
      <path d="M103 31L136 42V120H103Z" fill={THEM} />
      <circle cx="129" cy="82" r="3.5" fill={PAPER} />
      <Child x={64} s={1.1} fill={YOU} />
      <path d="M78 104L124 84" {...line(YOU, 7)} />
    </>
  ),
  "who-to-tell": (
    <>
      <path d="M75 44V120M136 44V120" {...line(INK, 2)} opacity="0.15" />
      <g>
        <Child x={24} y={92} s={0.55} fill={THEM} />
        <Child x={44} y={86} s={0.55} fill={THEM} />
        <Child x={62} y={92} s={0.55} fill={THEM} />
        <Child x={43} y={118} s={0.7} fill={YOU} />
      </g>
      <Child x={92} y={112} s={0.7} fill={YOU} />
      <Child x={119} y={112} s={0.7} fill={THEM} />
      <Child x={160} y={112} s={0.7} fill={YOU} />
    </>
  ),
  "say-it": (
    <>
      <Child x={52} s={1.1} fill={YOU} />
      <g opacity="0.5">
        <Child x={172} y={112} s={0.8} fill={THEM} />
      </g>
      <Child x={146} s={1} fill={THEM} />
      <Bubble x={50} y={14} w={92} h={34} fill={YOU} />
      <Stuck x={64} y={31} fill={PAPER} />
      <path d="M95 31h30" {...line(PAPER, 7)} />
    </>
  ),
  "what-helps": (
    <>
      <path d="M78 104L70 68M122 104L130 68" {...line(YOU, 8)} />
      <Child x={100} s={1.02} fill={YOU} />
      <rect x="52" y="20" width="96" height="50" rx="6" fill={PAPER} />
      <path d="M64 38L69 43L78 33" {...line(THEM, 4.5)} />
      <path d="M90 38H134M66 56H120" {...line(INK, 5)} opacity="0.25" />
    </>
  ),

  // Help
  help: (
    <>
      <rect x="0" y="112" width="200" height="8" {...QUIET} />
      <Shelter x={100} y={86} s={0.95} />
      <DotHere x={100} y={84} s={0.98} mood="caring" />
    </>
  ),
};
