import Image from "next/image";
import Link from "next/link";
import { cx } from "@/lib/util";

/**
 * The full stop that closes a heading. The person using this app is the only
 * one who can place it, which is the whole promise in one mark.
 */
export function Stop() {
  return (
    <>
      <span className="sr-only">.</span>
      <span aria-hidden="true" className="stop" />
    </>
  );
}

/** Heading text with its full stop, keeping the dot on the same line as the last word. */
export function Stopped({ children }: { children: string }) {
  const text = children.trim().replace(/\.$/, "");
  // A heading that already ends in its own punctuation keeps it.
  if (/[?!…:]$/.test(text)) return <>{text}</>;
  const cut = text.lastIndexOf(" ") + 1;
  // Someone's own very long word may have to break on a small phone.
  const long = text.length - cut > 10;
  return (
    <>
      {text.slice(0, cut)}
      <span className={cx("whitespace-nowrap", long && "max-sm:whitespace-normal")}>
        {text.slice(cut)}
        <Stop />
      </span>
    </>
  );
}

export function Logo({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <Image
      src="/icons/icon-192.png"
      width={size}
      height={size}
      alt=""
      unoptimized
      priority
      className={cx("shrink-0", className)}
    />
  );
}

export function Wordmark({ href = "/home", className }: { href?: string; className?: string }) {
  return (
    <Link
      href={href}
      className={cx("inline-flex min-h-12 items-center gap-2.5 rounded-xl pr-2", className)}
      aria-label="Let Me Finish, home"
    >
      <Logo size={34} />
      <span className="whitespace-nowrap font-display text-[1.0625rem] font-semibold @max-2xs:hidden">Let Me Finish</span>
    </Link>
  );
}
