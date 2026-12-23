"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  ChartLine,
  LifeBuoy,
  MessagesSquare,
  Route,
  Settings,
  Sun,
  WifiOff,
  type LucideIcon,
} from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { useData, useHydrated, useOnline } from "@/lib/hooks";
import { useStorageFailed } from "@/lib/store";
import { cx } from "@/lib/util";
import { Wordmark } from "./brand";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const PRIMARY: NavItem[] = [
  { href: "/home", label: "Today", icon: Sun },
  { href: "/talk", label: "Talk", icon: MessagesSquare },
  { href: "/practice", label: "Practice", icon: BookOpen },
  { href: "/journeys", label: "Journeys", icon: Route },
  { href: "/progress", label: "Progress", icon: ChartLine },
];

const SECONDARY: NavItem[] = [
  { href: "/support", label: "Support", icon: LifeBuoy },
  { href: "/settings", label: "Settings", icon: Settings },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SkipLink() {
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:font-semibold focus:text-ground"
    >
      Skip to main content
    </a>
  );
}

function OfflineNotice() {
  const online = useOnline();
  if (online) return null;
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 bg-ink px-4 py-2 text-center text-[0.9375rem] text-ground"
    >
      <WifiOff aria-hidden="true" className="size-4 shrink-0" />
      <span>You’re offline. Lessons, tools and the scripted partner still work.</span>
    </div>
  );
}

function StorageNotice() {
  const failed = useStorageFailed();
  if (!failed) return null;
  return (
    <div role="alert" className="bg-warn-wash px-4 py-2 text-center text-[0.9375rem] text-warn">
      Your browser isn’t letting this app save. Changes will be lost when you close this tab. Check that you’re not in
      private browsing.
    </div>
  );
}

function ShellSkeleton() {
  return (
    <div aria-busy="true">
      <p className="sr-only" role="status">
        Loading your space…
      </p>
      <div className="h-12 w-64 max-w-full rounded-full bg-sunk" />
      <div className="mt-5 h-5 w-80 max-w-full rounded-full bg-sunk" />
      <div className="mt-10 h-64 rounded-card bg-sunk" />
    </div>
  );
}

/**
 * Holds back the personal area until saved data has loaded, and sends anyone
 * who has not finished setting up back to the welcome page.
 */
function Gate({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const onboarded = useData((d) => Boolean(d.onboardedAt));
  const router = useRouter();

  useEffect(() => {
    if (hydrated && !onboarded) router.replace("/");
  }, [hydrated, onboarded, router]);

  if (!hydrated || !onboarded) return <ShellSkeleton />;
  return <>{children}</>;
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  // Support is open to everyone, at any moment, set up or not.
  const open = pathname === "/support";
  const onboarded = useData((d) => Boolean(d.onboardedAt));
  const hydrated = useHydrated();
  const showNav = !open || !hydrated || onboarded;

  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[15.5rem_1fr]">
      <SkipLink />

      {/* Wide screens: a side rail that stays put. */}
      <aside className="no-print hidden lg:block">
        <div className="sticky top-0 flex h-dvh flex-col overflow-y-auto px-5 py-6">
          <Wordmark className="self-start pl-2" href={showNav ? "/home" : "/"} />
          {showNav ? (
            <nav aria-label="Main" className="mt-8 flex flex-1 flex-col justify-between gap-8">
              <ul className="space-y-1">
                {PRIMARY.map((item) => (
                  <RailLink key={item.href} item={item} active={isActive(pathname, item.href)} />
                ))}
              </ul>
              <ul className="space-y-1">
                {SECONDARY.map((item) => (
                  <RailLink key={item.href} item={item} active={isActive(pathname, item.href)} />
                ))}
              </ul>
            </nav>
          ) : null}
        </div>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col">
        {/* Small screens: a slim top bar. */}
        <header className="@container no-print sticky top-0 z-30 flex items-center justify-between bg-ground/95 px-4 py-1.5 backdrop-blur lg:hidden">
          <Wordmark href={showNav ? "/home" : "/"} />
          {showNav ? (
            <nav aria-label="More" className="flex items-center">
              {SECONDARY.map((item) => {
                const active = isActive(pathname, item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-label={item.label}
                    aria-current={active ? "page" : undefined}
                    title={item.label}
                    className={cx(
                      "inline-flex size-12 items-center justify-center rounded-full",
                      active ? "bg-iris-wash text-iris" : "text-ink-soft hover:bg-sunk hover:text-ink",
                    )}
                  >
                    <Icon aria-hidden="true" className="size-[1.375rem]" />
                  </Link>
                );
              })}
            </nav>
          ) : null}
        </header>

        <OfflineNotice />
        <StorageNotice />

        <main
          id="main"
          tabIndex={-1}
          className="mx-auto w-full max-w-[68rem] flex-1 px-4 pb-32 pt-6 outline-none sm:px-8 lg:px-12 lg:pb-20 lg:pt-14"
        >
          {open ? children : <Gate>{children}</Gate>}
        </main>

        {/* Small screens: thumb-reach tabs. */}
        {showNav ? (
          <nav
            aria-label="Main"
            className="no-print safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface lg:hidden"
          >
            <ul className="mx-auto flex max-w-xl items-stretch justify-between px-1 pt-1.5">
              {PRIMARY.map((item) => {
                const active = isActive(pathname, item.href);
                const Icon = item.icon;
                return (
                  <li key={item.href} className="min-w-0 flex-1">
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cx(
                        "flex min-h-13 flex-col items-center justify-center gap-1 rounded-xl px-0.5 text-[min(0.8125rem,3.7vw)] font-semibold leading-none",
                        active ? "text-iris" : "text-ink-soft hover:text-ink",
                      )}
                    >
                      <Icon aria-hidden="true" className="size-[1.375rem]" strokeWidth={active ? 2.5 : 2} />
                      <span className="max-w-full truncate py-0.5">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        ) : null}
      </div>
    </div>
  );
}

function RailLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <li>
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cx(
          "flex min-h-12 items-center gap-3 rounded-full px-4 font-semibold transition-colors",
          active ? "bg-surface text-ink" : "text-ink-soft hover:text-ink",
        )}
      >
        <Icon aria-hidden="true" className={cx("size-5", active && "text-iris")} />
        <span className="flex-1">{item.label}</span>
        {active ? <span aria-hidden="true" className="size-2 rounded-full bg-iris" /> : null}
      </Link>
    </li>
  );
}

/** A quieter frame for one task at a time: a live conversation, the card you show someone. */
export function FocusShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <OfflineNotice />
      <StorageNotice />
      <main id="main" tabIndex={-1} className="flex w-full flex-1 flex-col outline-none">
        <Gate>{children}</Gate>
      </main>
    </div>
  );
}

/** Plain public pages: setting up, privacy, and pages that aren't there. */
export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <header className="no-print px-4 py-3 sm:px-8">
        <div className="mx-auto flex max-w-[68rem] items-center justify-between">
          <Wordmark href="/" />
          <Link
            href="/support"
            className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-[0.9375rem] font-semibold text-ink-soft hover:bg-sunk hover:text-ink"
          >
            <LifeBuoy aria-hidden="true" className="size-4" />
            Support
          </Link>
        </div>
      </header>
      <OfflineNotice />
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[68rem] flex-1 px-4 pb-20 pt-6 outline-none sm:px-8 sm:pt-12">
        {children}
      </main>
    </div>
  );
}
