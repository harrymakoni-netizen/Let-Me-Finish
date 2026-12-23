import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cx } from "@/lib/util";

type Variant = "primary" | "secondary" | "quiet" | "night" | "danger";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold text-center select-none " +
  "transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 " +
  "aria-disabled:cursor-not-allowed aria-disabled:opacity-50";

const sizes: Record<Size, string> = {
  sm: "min-h-11 px-4 py-1.5 text-[0.9375rem]",
  md: "min-h-12 px-5 py-2 text-base",
  lg: "min-h-14 px-7 py-2.5 text-lg",
};

const variants: Record<Variant, string> = {
  primary: "bg-iris text-on-iris hover:bg-iris-deep",
  secondary: "border border-line-strong bg-surface text-ink hover:border-ink hover:bg-sunk",
  quiet: "text-iris hover:bg-iris-wash",
  night: "bg-on-night text-night hover:bg-white",
  danger: "bg-danger text-on-danger hover:bg-danger-deep",
};

function buttonClass(variant: Variant = "primary", size: Size = "md", extra?: string) {
  return cx(base, sizes[size], variants[variant], extra);
}

interface CommonProps {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  iconAfter?: ReactNode;
  block?: boolean;
}

export function Button({
  variant,
  size,
  icon,
  iconAfter,
  block,
  className,
  children,
  type = "button",
  ...rest
}: CommonProps & ComponentProps<"button">) {
  return (
    <button type={type} className={buttonClass(variant, size, cx(block && "w-full", className))} {...rest}>
      {icon}
      <span>{children}</span>
      {iconAfter}
    </button>
  );
}

export function ButtonLink({
  variant,
  size,
  icon,
  iconAfter,
  block,
  className,
  children,
  ...rest
}: CommonProps & ComponentProps<typeof Link>) {
  return (
    <Link className={buttonClass(variant, size, cx(block && "w-full", className))} {...rest}>
      {icon}
      <span>{children}</span>
      {iconAfter}
    </Link>
  );
}

/** A round button that shows only an icon. `label` is required for screen readers. */
export function IconButton({
  label,
  className,
  children,
  type = "button",
  ...rest
}: { label: string } & ComponentProps<"button">) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cx(
        "inline-flex size-12 shrink-0 items-center justify-center rounded-full text-ink-soft",
        "transition-colors hover:bg-sunk hover:text-ink disabled:opacity-50",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/** "Clear", "Report", "Edit": small text actions with a full-size touch target. */
export function TextButton({ className, type = "button", ...rest }: ComponentProps<"button">) {
  return (
    <button
      type={type}
      className={cx(
        "inline-flex min-h-11 items-center gap-1.5 rounded-lg text-[0.9375rem] font-semibold text-iris",
        "underline decoration-transparent underline-offset-4 hover:decoration-current",
        className,
      )}
      {...rest}
    />
  );
}
