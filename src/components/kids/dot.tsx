import { cx } from "@/lib/util";
import { ARC } from "../brand";

/**
 * Dot: the dot from the mark, with a face. Dot reads things out, waits, and
 * never says anything about how a child speaks.
 */

export type Mood = "hello" | "talking" | "listening" | "happy" | "caring" | "okay" | "hard";

const FACE = "var(--on-voice)";
const stroke = { fill: "none", stroke: FACE, strokeWidth: 4, strokeLinecap: "round" as const };

/** The face alone, drawn around (0, 0) in a circle of radius 34. */
export function DotFace({ mood }: { mood: Mood }) {
  // Listening looks up at whoever is speaking.
  const eye = mood === "listening" ? { dx: 3, dy: -5 } : { dx: 0, dy: 0 };
  return (
    <>
      <circle r="34" fill="var(--voice)" />
      {mood === "happy" ? (
        <path d="M-18 -4Q-12.5 -12 -7 -4M7 -4Q12.5 -12 18 -4" {...stroke} />
      ) : (
        <g fill={FACE}>
          <ellipse cx={-12 + eye.dx} cy={-5 + eye.dy} rx="4.2" ry="5.4" />
          <ellipse cx={12 + eye.dx} cy={-5 + eye.dy} rx="4.2" ry="5.4" />
        </g>
      )}
      {mood === "talking" ? (
        <ellipse className="dot-mouth" cx="0" cy="13" rx="6.5" ry="6" fill={FACE} />
      ) : mood === "happy" ? (
        <path d="M-11 8H11A11 11 0 0 1 -11 8Z" fill={FACE} stroke={FACE} strokeWidth="3" strokeLinejoin="round" />
      ) : mood === "listening" ? (
        <path d="M-5 13Q1 17 7 12" {...stroke} />
      ) : mood === "caring" ? (
        <>
          <path d="M-6 14Q0 18 6 14" {...stroke} />
          <path d="M-18 -16Q-13 -20 -8 -18M8 -18Q13 -20 18 -16" {...stroke} strokeWidth="3" />
        </>
      ) : mood === "okay" ? (
        <path d="M-9 13H9" {...stroke} />
      ) : mood === "hard" ? (
        <>
          <path d="M-9 17Q0 9 9 17" {...stroke} />
          <path d="M-19 -13Q-14 -18 -8 -18M8 -18Q14 -18 19 -13" {...stroke} strokeWidth="3" />
        </>
      ) : (
        <path d="M-10 9Q0 20 10 9" {...stroke} />
      )}
    </>
  );
}

export function Dot({ mood = "hello", className }: { mood?: Mood; className?: string }) {
  return (
    <svg viewBox="0 0 108 102" overflow="visible" aria-hidden="true" className={cx("forced-color-adjust-auto", className)}>
      <path d={ARC} fill="currentColor" className={mood === "listening" ? "held" : undefined} />
      <g transform="translate(54 67)">
        <g className={mood === "hello" || mood === "happy" ? "dot-hop" : undefined}>
          <DotFace mood={mood} />
        </g>
      </g>
    </svg>
  );
}
