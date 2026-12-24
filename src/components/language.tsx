"use client";

import { Languages } from "lucide-react";
import { Fragment, useEffect, useId, useRef, useSyncExternalStore, type ReactNode } from "react";
import { LANGUAGES, currentLanguage, fill, onLanguageChange, t, type Lang, type Vars } from "@/lib/i18n";
import { useApp } from "@/lib/store";
import { cx } from "@/lib/util";

export function useLanguage(): Lang {
  return useSyncExternalStore(onLanguageChange, currentLanguage, () => "en");
}

const SUFFIX = " · Let Me Finish";

/** Page titles come from the server in English; keep the browser tab in the chosen language too. */
function useTranslatedTitle(lang: Lang) {
  const english = useRef<string | null>(null);
  useEffect(() => {
    let shown = "";
    const apply = () => {
      const now = document.title;
      if (now !== shown) english.current = now.endsWith(SUFFIX) ? now.slice(0, -SUFFIX.length) : null;
      if (english.current === null) return;
      const next = t(english.current) + SUFFIX;
      shown = next;
      if (next !== now) document.title = next;
    };
    // After a switch the tab still shows the old language: start again from the English.
    if (english.current !== null) shown = document.title;
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [lang]);
}

/** Draws everything inside it afresh whenever the language changes. */
export function LanguageBoundary({ children }: { children: ReactNode }) {
  const lang = useLanguage();
  useTranslatedTitle(lang);
  return <Fragment key={lang}>{children}</Fragment>;
}

/**
 * A translated sentence with markup inside it:
 *
 *   rich("Call <b>{number}</b> now.", { b: (s) => <strong>{s}</strong> }, { number })
 */
export function rich(source: string, tags: Record<string, (text: string) => ReactNode>, vars: Vars = {}): ReactNode {
  return t(source)
    .split(/(<([a-z]+)>.*?<\/\2>)/)
    .map((part, i, parts) => {
      // split() also hands back the tag's name on its own, after each match.
      if (i % 3 === 2) return null;
      const match = /^<([a-z]+)>(.*)<\/\1>$/.exec(part);
      if (!match || i % 3 !== 1) return fill(part, vars);
      const name = parts[i + 1];
      return <Fragment key={i}>{tags[name]?.(fill(match[2], vars)) ?? fill(match[2], vars)}</Fragment>;
    });
}

/** Words in a page that is otherwise put together on the server, where everything is English. */
export function Say({ text }: { text: string }) {
  return <>{t(text)}</>;
}

/** Set just before a switch, so whoever made it finds the same control under their hands afterwards. */
let returnTo: "compact" | "full" | null = null;

/** Choose the language. `compact` is the small one in the corner of the public pages. */
export function LanguageSelect({ compact, className }: { compact?: boolean; className?: string }) {
  const id = useId();
  const lang = useLanguage();
  const update = useApp((s) => s.updateSettings);
  const ref = useRef<HTMLSelectElement>(null);
  const kind = compact ? "compact" : "full";

  useEffect(() => {
    if (returnTo !== kind) return;
    returnTo = null;
    ref.current?.focus({ preventScroll: true });
  }, [kind]);

  const select = (
    <select
      ref={ref}
      id={id}
      value={lang}
      onChange={(e) => {
        returnTo = kind;
        update({ language: e.target.value as Lang });
      }}
      className={
        compact
          ? "min-h-11 max-w-[9.5rem] cursor-pointer truncate rounded-lg border-0 bg-transparent py-2 pl-1 pr-7 font-medium text-ink-soft hover:text-ink"
          : "min-h-13 w-full rounded-field border border-line-strong bg-ground px-4 py-3 pr-10 text-ink transition-colors hover:border-ink"
      }
    >
      {LANGUAGES.map((l) => (
        <option key={l.id} value={l.id} lang={l.locale}>
          {l.name}
        </option>
      ))}
    </select>
  );

  if (compact)
    return (
      <span className={cx("inline-flex items-center gap-1 text-ink-soft", className)}>
        <label htmlFor={id} className="flex items-center">
          <Languages aria-hidden="true" className="size-[1.125rem]" />
          <span className="sr-only">{t("Language")}</span>
        </label>
        {select}
      </span>
    );
  return (
    <div className={cx("space-y-1.5", className)}>
      <label htmlFor={id} className="block font-semibold">
        {t("Language")}
      </label>
      {select}
    </div>
  );
}
