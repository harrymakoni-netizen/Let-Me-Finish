"use client";

import { useId, useState, type PointerEvent } from "react";
import { midSentence, t } from "@/lib/i18n";
import type { ISO } from "@/lib/types";
import { cx, formatDay } from "@/lib/util";

/**
 * One self-rating over time. Dots sit at their real dates on a fixed 1 to 5
 * scale, so the picture never exaggerates a small change. The table carries
 * the same numbers.
 */
export function Trend({
  title,
  low,
  high,
  points,
}: {
  title: string;
  low: string;
  high: string;
  points: { at: ISO; value: number }[];
}) {
  const [near, setNear] = useState<number | null>(null);
  const titleId = useId();
  const times = points.map((p) => new Date(p.at).getTime());
  const from = Math.min(...times);
  const span = Math.max(...times) - from;
  const x = (i: number) => (span === 0 ? 50 : 3 + ((times[i] - from) / span) * 94);
  const y = (value: number) => 8 + ((5 - value) / 4) * 84;
  const latest = points[points.length - 1];
  const shown = near === null ? null : points[near];

  const find = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const at = ((e.clientX - box.left) / box.width) * 100;
    let best = 0;
    for (let i = 1; i < points.length; i++) if (Math.abs(x(i) - at) < Math.abs(x(best) - at)) best = i;
    setNear(best);
  };

  return (
    <section aria-labelledby={titleId} className="rounded-card bg-surface p-5 sm:p-7">
      <h3 id={titleId} className="text-xl">
        {title}
      </h3>
      <p className="mt-1 min-h-6 text-[0.9375rem] text-ink-soft" aria-hidden={near !== null}>
        {shown
          ? t("{date}: {n} of 5", { date: formatDay(shown.at), n: shown.value })
          : t("Most recently {n} of 5, {date}", { date: formatDay(latest.at), n: latest.value })}
      </p>
      <div className="mt-4" aria-hidden="true">
        <p className="text-sm text-ink-faint">5, {midSentence(high)}</p>
        <div
          className="relative my-1.5 h-32 touch-pan-y"
          onPointerMove={find}
          onPointerDown={find}
          onPointerLeave={() => setNear(null)}
        >
          {[1, 2, 3, 4, 5].map((v) => (
            <span key={v} className="absolute inset-x-0 h-px bg-line" style={{ top: `${y(v)}%` }} />
          ))}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible text-sea forced-color-adjust-auto"
          >
            <polyline
              points={points.map((p, i) => `${x(i)},${y(p.value)}`).join(" ")}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {near !== null ? <span className="absolute inset-y-0 w-px bg-line-strong" style={{ left: `${x(near)}%` }} /> : null}
          {points.map((p, i) => (
            <span
              key={`${p.at}-${i}`}
              className={cx(
                "absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-voice-art ring-2 ring-surface",
                i === near ? "size-4" : "size-2.5",
              )}
              style={{ left: `${x(i)}%`, top: `${y(p.value)}%` }}
            />
          ))}
        </div>
        <p className="text-sm text-ink-faint">1, {midSentence(low)}</p>
      </div>
      <details className="mt-3">
        <summary className="inline-flex min-h-11 cursor-pointer items-center text-[0.9375rem] font-semibold text-sea">
          {t("Show as a table")}
          <span className="sr-only">: {title}</span>
        </summary>
        <table className="mt-1 w-full text-left text-[0.9375rem]">
          <thead className="text-ink-soft">
            <tr>
              <th className="py-1.5 font-normal">{t("Date")}</th>
              <th className="py-1.5 font-normal">{t("Rating")}</th>
            </tr>
          </thead>
          <tbody>
            {[...points].reverse().map((p, i) => (
              <tr key={`${p.at}-${i}`} className="border-t border-line">
                <td className="py-1.5">{formatDay(p.at)}</td>
                <td className="py-1.5">{t("{n} of 5", { n: p.value })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
