import { ARC } from "../brand";

/**
 * The pieces every picture is made of.
 *
 * Whatever is pink is you, or yours; green belongs to everyone else. Everything
 * stands on the floor at y=120, inside an arch 200 wide whose round top is
 * centred on (100, 100), so nothing is cut off at any size.
 */

export const YOU = "var(--art-you)";
export const THEM = "var(--art-them)";
export const PAPER = "var(--art-paper)";
export const INK = "var(--art-ink)";
export const QUIET = { fill: INK, opacity: 0.14 } as const;

export const line = (stroke: string, width = 5) => ({
  fill: "none",
  stroke,
  strokeWidth: width,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
});

interface Placed {
  x: number;
  y?: number;
  s?: number;
  fill: string;
}

/** Someone, from the shoulders up. */
export const Person = ({ x, y = 120, s = 1, fill }: Placed) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill}>
    <circle cx="0" cy="-50" r="13" />
    <path d="M-23 0V-9A23 23 0 0 1 23 -9V0Z" />
  </g>
);

/** Someone smaller: mostly head. */
export const Child = ({ x, y = 120, s = 1, fill }: Placed) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill}>
    <circle cx="0" cy="-42" r="15" />
    <path d="M-18 0V-5A18 18 0 0 1 18 -5V0Z" />
  </g>
);

export function heads(n: number, y: number, s: number, gap: number, you?: number) {
  const x0 = 100 - ((n - 1) * gap) / 2;
  return Array.from({ length: n }, (_, i) => (
    <Person key={`${y}-${i}`} x={x0 + i * gap} y={y} s={s} fill={i === you ? YOU : THEM} />
  ));
}

/** A chair, side on. `flip` turns it to face left. */
export const Chair = ({ x, fill, flip }: { x: number; fill: string; flip?: boolean }) => (
  <g transform={`translate(${x} 120) scale(${flip ? -1 : 1} 1)`}>
    <path d="M-17 -72L-12 -34H16V0M-12 -34V0" {...line(fill, 7)} strokeLinecap="butt" />
    <path d="M-19 -76L-14 -36" {...line(fill, 11)} />
  </g>
);

export const Mug = ({ x, y, fill, flip }: { x: number; y: number; fill: string; flip?: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}>
    <path d="M15 -28H20A8 8 0 0 1 20 -10H14" {...line(fill, 5)} />
    <path d="M-17 -34H17V-12A12 12 0 0 1 5 0H-5A12 12 0 0 1 -17 -12Z" fill={fill} />
  </g>
);

export const Steam = ({ x, y }: { x: number; y: number }) => (
  <path d={`M${x - 6} ${y}c-5 -6 5 -10 0 -17M${x + 6} ${y}c-5 -6 5 -10 0 -17`} {...line(THEM, 3)} opacity="0.55" />
);

/** An old-fashioned handset: an arc with something at each end. */
export const Handset = ({ x, y, s = 1, fill, turn = 0 }: { x: number; y: number; s?: number; fill: string; turn?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`} fill={fill}>
    <path d="M-44 14C-44 -14 -24 -28 0 -28S44 -14 44 14C44 20 40 22 35 22H25C19 22 16 19 16 13V7C16 3 9 1 0 1S-16 3 -16 7V13C-16 19 -19 22 -25 22H-35C-40 22 -44 20 -44 14Z" />
  </g>
);

export const Mobile = ({ x, y, fill, screen }: { x: number; y: number; fill: string; screen: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x="-20" y="-72" width="40" height="72" rx="8" fill={fill} />
    <rect x="-14" y="-62" width="28" height="46" rx="2" fill={screen} />
    <circle cx="0" cy="-8" r="3" fill={screen} />
  </g>
);

/** Something being said. The tail points down, to the left or the right. */
export const Bubble = ({
  x,
  y,
  w,
  h,
  fill,
  tail = "left",
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  tail?: "left" | "right";
}) => {
  const foot = tail === "left" ? x + 14 : x + w - 14;
  const lean = tail === "left" ? -6 : 6;
  return (
    <g fill={fill}>
      <rect x={x} y={y} width={w} height={h} rx={Math.min(14, h / 2)} />
      <path d={`M${foot - 7} ${y + h - 3}H${foot + 7}L${foot + lean} ${y + h + 11}Z`} />
    </g>
  );
};

/** A sound coming again and again, and then the word. */
export const Stuck = ({ x, y, fill }: { x: number; y: number; fill: string }) => (
  <g>
    <g fill={fill}>
      <circle cx={x} cy={y} r="3.5" />
      <circle cx={x + 10} cy={y} r="3.5" />
      <circle cx={x + 20} cy={y} r="3.5" />
    </g>
    <path d={`M${x + 31} ${y}h14`} {...line(fill, 7)} />
  </g>
);

export const Star = ({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) => {
  const points = Array.from({ length: 10 }, (_, i) => {
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const reach = i % 2 ? r * 0.48 : r;
    return `${(x + Math.cos(angle) * reach).toFixed(1)},${(y + Math.sin(angle) * reach).toFixed(1)}`;
  });
  return <polygon points={points.join(" ")} {...line(fill, r * 0.22)} fill={fill} />;
};

export const Ball = ({ x, y, r = 11, fill, seam }: { x: number; y: number; r?: number; fill: string; seam: string }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill={fill} />
    <path
      d={`M${x - r * 0.62} ${y - r * 0.66}Q${x + r * 0.05} ${y} ${x - r * 0.62} ${y + r * 0.66}M${x + r * 0.62} ${y - r * 0.66}Q${x - r * 0.05} ${y} ${x + r * 0.62} ${y + r * 0.66}`}
      {...line(seam, r * 0.18)}
    />
  </g>
);

/** The arc of the mark, held over someone. 108 wide before scaling, with its feet at `y`. */
export const Shelter = ({ x, y, s = 1, fill = THEM }: { x: number; y: number; s?: number; fill?: string }) => (
  <path d={ARC} transform={`translate(${x - 54 * s} ${y - 62 * s}) scale(${s})`} fill={fill} />
);
