import Link from "next/link";
import { t } from "@/lib/i18n";
import { cx } from "@/lib/util";

/** The arc of the fermata: broad where it holds, fine where it lands. Drawn 108 wide, 62 high. */
export const ARC = "M0 62C0 27 23 0 54 0S108 27 108 62H98.5C95.5 39 78 24 54 24S12.5 39 9.5 62Z";

/** The arc alone, for places that supply their own dot. */
export function Arc({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 108 62" aria-hidden="true" className={cx("forced-color-adjust-auto", className)}>
      <path d={ARC} fill="currentColor" />
    </svg>
  );
}

/**
 * The mark: a fermata, which in written music means "hold this for as long as
 * you like". Everyone else waits. The dot is the person speaking.
 */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 108 72" overflow="visible" aria-hidden="true" className={cx("forced-color-adjust-auto", className)}>
      <path d={ARC} fill="currentColor" />
      <circle cx="54" cy="57" r="14.5" fill="var(--voice-art)" />
    </svg>
  );
}

/** `tight` leaves room for a language menu beside it on the smallest phones. */
export function Wordmark({ href = "/home", tight, className }: { href?: string; tight?: boolean; className?: string }) {
  return (
    <Link
      href={href}
      className={cx("inline-flex min-h-12 items-center gap-3 rounded-lg pr-2", className)}
      aria-label={t("Let Me Finish, home")}
    >
      <Mark className="w-10 shrink-0" />
      <span
        className={cx(
          "whitespace-nowrap font-display text-[1.1875rem] font-semibold",
          tight ? "@max-[22rem]:hidden" : "@max-2xs:hidden",
        )}
      >
        Let Me Finish
      </span>
    </Link>
  );
}
