import Link from "next/link";
import { ArrowLeft, ArrowRight, Info, TriangleAlert } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { Stopped } from "@/components/brand";
import { cx } from "@/lib/util";

export function Card({
  as: Tag = "div",
  className,
  children,
  ...rest
}: { as?: "div" | "section" | "article" | "li" } & ComponentProps<"div">) {
  return (
    <Tag className={cx("rounded-card bg-surface p-5 sm:p-7", className)} {...(rest as object)}>
      {children}
    </Tag>
  );
}

/** A whole row that is one link. */
export function LinkRow({
  href,
  title,
  detail,
  meta,
  lead,
  className,
}: {
  href: string;
  title: string;
  detail?: ReactNode;
  meta?: ReactNode;
  /** Something small to show before the text, such as a plan or an icon. */
  lead?: ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cx(
        "group flex items-center gap-4 rounded-card bg-surface p-4 transition-shadow duration-200 hover:shadow-lift sm:gap-5 sm:p-5",
        className,
      )}
    >
      {lead ? <span className="shrink-0 @max-2xs:hidden">{lead}</span> : null}
      <span className="min-w-0 flex-1 wrap-anywhere">
        <span className="block font-display text-lg font-semibold leading-snug">{title}</span>
        {detail ? <span className="mt-1 block text-[0.9375rem] leading-snug text-ink-soft">{detail}</span> : null}
        {meta ? <span className="mt-1.5 block text-sm text-ink-faint">{meta}</span> : null}
      </span>
      <ArrowRight
        aria-hidden="true"
        className="size-5 shrink-0 text-ink-faint transition-transform duration-200 group-hover:translate-x-1 group-hover:text-iris"
      />
    </Link>
  );
}

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="-ml-1 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-1 text-[0.9375rem] font-semibold text-ink-soft hover:text-ink"
    >
      <ArrowLeft aria-hidden="true" className="size-4" />
      {children}
    </Link>
  );
}

export function PageHeader({
  title,
  lead,
  back,
  actions,
}: {
  title: string;
  lead?: ReactNode;
  back?: { href: string; label: string };
  actions?: ReactNode;
}) {
  return (
    <header className="mb-8 sm:mb-10">
      {back ? (
        <div className="-mt-3 mb-3">
          <BackLink href={back.href}>{back.label}</BackLink>
        </div>
      ) : null}
      <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-[1fr_auto]">
        <h1 className="min-w-0 max-w-[18ch] break-words text-[min(2.5rem,13vw)] sm:text-6xl">
          <Stopped>{title}</Stopped>
        </h1>
        {lead ? <p className="max-w-[36rem] text-lg leading-relaxed text-ink-soft sm:col-start-1">{lead}</p> : null}
        {actions ? <div className="mt-1 sm:col-start-2 sm:row-start-1 sm:mt-0 sm:self-end">{actions}</div> : null}
      </div>
    </header>
  );
}

export function SectionTitle({
  children,
  id,
  detail,
  action,
}: {
  children: ReactNode;
  id?: string;
  detail?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
      <div>
        <h2 id={id} className="text-2xl">
          {children}
        </h2>
        {detail ? <p className="mt-1 max-w-prose text-ink-soft">{detail}</p> : null}
      </div>
      {action}
    </div>
  );
}

type Tone = "info" | "note" | "warn" | "danger";

const toneClass: Record<Tone, string> = {
  info: "bg-iris-wash",
  note: "bg-sunk",
  warn: "bg-warn-wash",
  danger: "bg-danger-wash",
};

export function Callout({
  tone = "note",
  title,
  children,
  icon,
  className,
  role,
}: {
  tone?: Tone;
  title?: string;
  children: ReactNode;
  icon?: ReactNode;
  className?: string;
  role?: "status" | "alert" | "note";
}) {
  const Icon = tone === "warn" || tone === "danger" ? TriangleAlert : Info;
  return (
    <div role={role} className={cx("flex gap-3 rounded-field p-4 sm:px-5", toneClass[tone], className)}>
      <span className={cx("mt-0.5 shrink-0", tone === "danger" ? "text-danger" : tone === "warn" ? "text-warn" : "text-iris")}>
        {icon ?? <Icon aria-hidden="true" className="size-5" />}
      </span>
      <div className="min-w-0 space-y-1.5 text-[0.9375rem] leading-relaxed">
        {title ? <p className="text-base font-semibold">{title}</p> : null}
        {children}
      </div>
    </div>
  );
}

/**
 * A line with a stop for each stage. The solid dot is where you are; stages
 * behind you are filled in, stages ahead are hollow.
 */
export function Track({ stages, current, className }: { stages: readonly string[]; current: number; className?: string }) {
  return (
    <div className={cx("@container", className)}>
      <ol className="flex">
        {stages.map((stage, i) => {
          const state = i < current ? "past" : i === current ? "here" : "ahead";
          return (
            <li key={stage} aria-current={state === "here" ? "step" : undefined} className="relative min-w-0 flex-1 last:flex-none">
              {i < stages.length - 1 ? (
                <span
                  aria-hidden="true"
                  className={cx("absolute left-3 right-0 top-[0.6875rem] h-0.5", state === "past" ? "bg-iris" : "bg-line")}
                />
              ) : null}
              <span aria-hidden="true" className="relative flex size-6 items-center justify-center">
                <span
                  className={cx(
                    "rounded-full",
                    state === "here" && "size-6 bg-iris",
                    state === "past" && "size-3 bg-iris",
                    state === "ahead" && "size-3.5 border-2 border-line-strong bg-ground",
                  )}
                />
              </span>
              <span
                className={cx(
                  "mt-1.5 block pr-2 text-sm leading-tight",
                  // Where there is no room for every name, only the current one shows.
                  state === "here" ? "font-semibold text-ink" : "text-ink-faint @max-2xs:sr-only",
                )}
              >
                {stage}
                <span className="sr-only">{state === "past" ? " (behind you)" : state === "here" ? " (you are here)" : ""}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function Tag({ children, tone = "plain" }: { children: ReactNode; tone?: "plain" | "iris" | "warn" }) {
  const tones = {
    plain: "bg-sunk text-ink-soft",
    iris: "bg-iris-wash text-ink",
    warn: "bg-warn-wash text-warn",
  };
  return (
    <span className={cx("inline-flex items-center rounded-full px-3 py-0.5 text-sm font-semibold", tones[tone])}>
      {children}
    </span>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-card border-2 border-dashed border-line px-6 py-10 sm:px-10">
      <p className="font-display text-xl font-semibold">{title}</p>
      {children ? <div className="mt-2 max-w-prose text-ink-soft">{children}</div> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
