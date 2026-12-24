"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  ChartLine,
  House,
  LifeBuoy,
  MessagesSquare,
  Puzzle,
  Route,
  Settings,
  Sun,
  Users,
  WifiOff,
  type LucideIcon,
} from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { useData, useHydrated, useOnline } from "@/lib/hooks";
import { msg, t } from "@/lib/i18n";
import { useStorageFailed } from "@/lib/store";
import { cx } from "@/lib/util";
import { Wordmark } from "./brand";
import { LanguageSelect } from "./language";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const PRIMARY: NavItem[] = [
  { href: "/home", label: msg("Today"), icon: Sun },
  { href: "/talk", label: msg("Talk"), icon: MessagesSquare },
  { href: "/practice", label: msg("Practice"), icon: BookOpen },
  { href: "/journeys", label: msg("Journeys"), icon: Route },
  { href: "/progress", label: msg("Progress"), icon: ChartLine },
];

const SECONDARY: NavItem[] = [
  { href: "/support", label: msg("Support"), icon: LifeBuoy },
  { href: "/settings", label: msg("Settings"), icon: Settings },
];

/** A child has fewer places to go. What is for their grown-up sits behind a question. */
const CHILD_PRIMARY: NavItem[] = [
  { href: "/home", label: msg("Home"), icon: House },
  { href: "/talk", label: msg("Talk"), icon: MessagesSquare },
  { href: "/practice", label: msg("Play"), icon: Puzzle },
];

const CHILD_SECONDARY: NavItem[] = [
  { href: "/support", label: msg("Help"), icon: LifeBuoy },
  { href: "/settings", label: msg("Grown-ups"), icon: Users },
];

const NOT_FOR_CHILDREN = ["/journeys", "/progress", "/card", "/practice/words", "/talk/scene"];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SkipLink() {
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-ink focus:px-5 focus:py-3 focus:font-semibold focus:text-ground"
    >
      {t("Skip to main content")}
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
      <span>{t("You’re offline. Lessons, tools and the scripted partner still work.")}</span>
    </div>
  );
}

function StorageNotice() {
  const failed = useStorageFailed();
  if (!failed) return null;
  return (
    <div role="alert" className="bg-warn-wash px-4 py-2 text-center text-[0.9375rem] text-warn">
      {t(
        "Your browser isn’t letting this app save. Changes will be lost when you close this tab. Check that you’re not in private browsing.",
      )}
    </div>
  );
}

function ShellSkeleton() {
  return (
    <div aria-busy="true">
      <p className="sr-only" role="status">
        {t("Loading your space…")}
      </p>
      <div className="stage band pb-14 pt-10 sm:pb-20 sm:pt-16 max-lg:short:pt-4">
        <div className="h-14 w-80 max-w-full rounded-lg bg-surface" />
        <div className="mt-5 h-5 w-96 max-w-full rounded-lg bg-surface" />
      </div>
      <div className="mt-10 h-64 rounded-card bg-surface" />
    </div>
  );
}

/**
 * Holds back the personal area until saved data has loaded. Anyone who has not
 * finished setting up goes back to the welcome page, and a child goes home from
 * a page that isn't meant for them.
 */
function Gate({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const onboarded = useData((d) => Boolean(d.onboardedAt));
  const child = useData((d) => d.profile.ageGroup === "child");
  const pathname = usePathname();
  const router = useRouter();
  const elsewhere = child && NOT_FOR_CHILDREN.some((path) => isActive(pathname, path));

  useEffect(() => {
    if (hydrated && !onboarded) router.replace("/");
    else if (hydrated && elsewhere) router.replace("/home");
  }, [hydrated, onboarded, elsewhere, router]);

  if (!hydrated || !onboarded || elsewhere) return <ShellSkeleton />;
  return <>{children}</>;
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  // Support is open to everyone, at any moment, set up or not.
  const open = pathname === "/support";
  const onboarded = useData((d) => Boolean(d.onboardedAt));
  const hydrated = useHydrated();
  const showNav = !open || !hydrated || onboarded;
  const child = useData((d) => d.profile.ageGroup === "child");
  const primary = child ? CHILD_PRIMARY : PRIMARY;
  const secondary = child ? CHILD_SECONDARY : SECONDARY;

  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <header className="stage no-print @container sticky top-0 z-30 short:static cramped:static">
        <div className="mx-auto flex min-h-16 w-full max-w-[74rem] items-center justify-between gap-6 gutter lg:min-h-18">
          <Wordmark href={showNav ? "/home" : "/"} />
          {showNav ? (
            <>
              <nav aria-label={t("Main")} className="hidden flex-1 lg:block">
                <ul className="flex justify-center gap-1">
                  {primary.map((item) => {
                    const active = isActive(pathname, item.href);
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          className={cx(
                            "relative flex min-h-12 items-center rounded-lg px-4 font-medium transition-colors",
                            active ? "text-ink" : "text-ink-soft hover:text-ink",
                          )}
                        >
                          {t(item.label)}
                          {active ? (
                            <span
                              aria-hidden="true"
                              className="absolute bottom-1 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-voice"
                            />
                          ) : null}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>
              <nav aria-label={t("More")} className="flex items-center max-lg:-mr-3">
                {secondary.map((item) => {
                  const active = isActive(pathname, item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-label={t(item.label)}
                      aria-current={active ? "page" : undefined}
                      className={cx(
                        "inline-flex min-h-12 min-w-12 items-center justify-center gap-2 rounded-lg font-medium transition-colors lg:px-3",
                        active ? "bg-surface text-ink" : "text-ink-soft hover:text-ink",
                      )}
                    >
                      <Icon aria-hidden="true" className="size-[1.375rem] lg:size-[1.125rem]" />
                      <span className="max-lg:hidden">{t(item.label)}</span>
                    </Link>
                  );
                })}
              </nav>
            </>
          ) : null}
        </div>
      </header>

      <OfflineNotice />
      <StorageNotice />

      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[74rem] flex-1 gutter pb-32 outline-none lg:pb-24">
        {open ? children : <Gate>{children}</Gate>}
      </main>

      {/* Small screens: thumb-reach tabs. */}
      {showNav ? (
        <nav
          aria-label={t("Main")}
          className="no-print safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-ground cramped:static lg:hidden"
        >
          <ul className="mx-auto flex max-w-xl items-stretch justify-between px-1 pt-1.5">
            {primary.map((item) => {
              const active = isActive(pathname, item.href);
              const Icon = item.icon;
              return (
                // Wider names get more of the bar: "Aujourd’hui" needs what "Parler" can spare.
                <li key={item.href} className="min-w-0 flex-auto">
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cx(
                      "flex min-h-13 flex-col items-center justify-center gap-1 rounded-lg px-0.5 text-[min(0.8125rem,3.5vw)] font-semibold leading-none",
                      active ? "text-sea" : "text-ink-soft",
                    )}
                  >
                    <span
                      className={cx(
                        "flex h-7 w-[min(3rem,12.5vw)] items-center justify-center rounded-t-full rounded-b-sm",
                        active && "bg-sea-wash",
                      )}
                    >
                      <Icon aria-hidden="true" className="size-5" strokeWidth={active ? 2.4 : 2} />
                    </span>
                    <span className="max-w-full truncate py-0.5">{t(item.label)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}
    </div>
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
      <header className="stage no-print @container">
        <div className="mx-auto flex min-h-16 max-w-[74rem] items-center justify-between gutter lg:min-h-18">
          <Wordmark href="/" tight />
          <span className="flex items-center gap-1 sm:gap-4">
            <LanguageSelect compact />
            <Link
              href="/support"
              aria-label={t("Support")}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg px-2 font-medium text-ink-soft hover:text-ink"
            >
              <LifeBuoy aria-hidden="true" className="size-[1.125rem]" />
              <span className="max-sm:hidden">{t("Support")}</span>
            </Link>
          </span>
        </div>
      </header>
      <OfflineNotice />
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[74rem] flex-1 gutter pb-24 outline-none">
        {children}
      </main>
    </div>
  );
}
