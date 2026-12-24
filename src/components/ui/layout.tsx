import Link from "next/link";
import { ArrowLeft, ArrowRight, Info, TriangleAlert } from "lucide-react";
import type { ComponentProps, ReactNode, Ref } from "react";
import { t } from "@/lib/i18n";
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
        "group flex items-center gap-4 rounded-card bg-surface p-4 transition-colors duration-200 hover:bg-sea-wash sm:gap-5 sm:p-5",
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
        className="size-5 shrink-0 text-ink-faint transition-transform duration-200 group-hover:translate-x-1 group-hover:text-sea"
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

/** The top of a page: a band of stage from edge to edge, with whatever the page opens with. */
export function Band({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <header
      className={cx(
        "stage band mb-10 pb-10 pt-8 sm:mb-14 sm:pb-16 sm:pt-14 max-lg:short:mb-8 max-lg:short:pb-8 max-lg:short:pt-4",
        className,
      )}
    >
      {children}
    </header>
  );
}

export const titleClass = "min-w-0 break-words text-[min(2.625rem,13vw)] sm:text-6xl lg:text-7xl";

export function PageHeader({
  title,
  lead,
  back,
  actions,
  children,
  titleRef,
}: {
  title: string;
  lead?: ReactNode;
  back?: { href: string; label: string };
  actions?: ReactNode;
  /** Anything else that belongs on the stage, under the title. */
  children?: ReactNode;
  /** For screens that hand focus back to their title. */
  titleRef?: Ref<HTMLHeadingElement>;
}) {
  return (
    <Band className={back && "pt-3 sm:pt-6"}>
      {back ? (
        <div className="mb-4 sm:mb-6">
          <BackLink href={back.href}>{back.label}</BackLink>
        </div>
      ) : null}
      <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-[1fr_auto]">
        <h1 ref={titleRef} tabIndex={titleRef ? -1 : undefined} className={cx(titleClass, "max-w-[17ch]")}>
          {title}
        </h1>
        {lead ? (
          <p className="max-w-[38rem] text-lg leading-relaxed text-ink-soft sm:col-start-1 sm:text-xl sm:leading-relaxed">
            {lead}
          </p>
        ) : null}
        {actions ? <div className="mt-1 sm:col-start-2 sm:row-start-1 sm:mt-0 sm:self-end">{actions}</div> : null}
      </div>
      {children}
    </Band>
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
        <h2 id={id} className="text-[1.75rem] sm:text-3xl">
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
  info: "bg-sea-wash",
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
      <span className={cx("mt-0.5 shrink-0", tone === "danger" ? "text-danger" : tone === "warn" ? "text-warn" : "text-sea")}>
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
 * A path in hops: one arc from each stage to the next. The dot is where you
 * are. Arcs behind you are drawn in; arcs ahead are only dashed.
 */
export function Track({ stages, current, className }: { stages: readonly string[]; current: number; className?: string }) {
  return (
    <div className={cx("@container", className)}>
      <ol className="flex">
        {stages.map((stage, i) => {
          const state = i < current ? "past" : i === current ? "here" : "ahead";
          return (
            <li
              key={stage}
              aria-current={state === "here" ? "step" : undefined}
              className="relative min-w-0 flex-1 pt-7 last:flex-none"
            >
              {i < stages.length - 1 ? (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 100 40"
                  preserveAspectRatio="none"
                  className={cx(
                    "absolute left-2.5 top-0 h-9 w-full overflow-visible forced-color-adjust-auto",
                    state === "past" ? "text-ink" : "text-line-strong",
                  )}
                >
                  <path
                    d="M2 38C14 -11 86 -11 98 38"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={state === "past" ? 3 : 2}
                    strokeDasharray={state === "past" ? undefined : "2 7"}
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              ) : null}
              <span aria-hidden="true" className="relative flex size-5 items-center justify-center">
                <span
                  className={cx(
                    "rounded-full",
                    state === "here" && "size-5 bg-voice-art",
                    state === "past" && "size-3 bg-ink",
                    state === "ahead" && "size-3 border-2 border-line-strong",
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
                <span className="sr-only">{state === "past" ? ` ${t("(behind you)")}` : state === "here" ? ` ${t("(you are here)")}` : ""}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function Tag({ children, tone = "plain" }: { children: ReactNode; tone?: "plain" | "sea" | "warn" }) {
  const tones = {
    plain: "bg-sunk text-ink-soft",
    sea: "bg-sea-wash text-ink",
    warn: "bg-warn-wash text-warn",
  };
  return (
    <span className={cx("inline-flex items-center rounded-md px-2.5 py-0.5 text-sm font-semibold", tones[tone])}>{children}</span>
  );
}

/** A whole page for something that has been deleted, renamed or never was. */
export function NotHere({ title, children, action }: { title: string; children: ReactNode; action: ReactNode }) {
  return (
    <div>
      <PageHeader title={title} lead={children} />
      {action}
    </div>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-card bg-surface px-6 py-10 sm:px-10">
      <p className="font-display text-xl font-semibold">{title}</p>
      {children ? <div className="mt-2 max-w-prose text-ink-soft">{children}</div> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
