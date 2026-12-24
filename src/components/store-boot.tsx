"use client";

import { useEffect } from "react";
import { STORAGE_KEY, UI_PREFS_KEY } from "@/lib/data";
import { guessLanguage, locale, setLanguage } from "@/lib/i18n";
import { useApp } from "@/lib/store";
import type { Settings } from "@/lib/types";

function applyUiPrefs(settings: Settings) {
  const el = document.documentElement;
  if (settings.theme === "system") el.removeAttribute("data-theme");
  else el.setAttribute("data-theme", settings.theme);
  el.style.setProperty("--font-scale", String(settings.fontScale));
  if (settings.motion === "reduce") el.setAttribute("data-motion", "reduce");
  else el.removeAttribute("data-motion");
  if (settings.contrast === "more") el.setAttribute("data-contrast", "more");
  else el.removeAttribute("data-contrast");
  try {
    localStorage.setItem(
      UI_PREFS_KEY,
      JSON.stringify({
        language: settings.language,
        theme: settings.theme,
        fontScale: settings.fontScale,
        motion: settings.motion,
        contrast: settings.contrast,
      }),
    );
  } catch {
    /* preferences still apply for this visit */
  }
}

/** Speak the chosen language, or the browser's, and then let the page be seen. */
async function applyLanguage(settings: Settings) {
  const el = document.documentElement;
  // If the words can't be fetched, English is better than an empty page.
  if (await setLanguage(settings.language ?? guessLanguage(navigator.languages))) el.lang = locale();
  el.removeAttribute("data-translating");
}

async function registerServiceWorker() {
  if (process.env.NODE_ENV !== "production") return;
  if (!("serviceWorker" in navigator)) return;
  const build = process.env.NEXT_PUBLIC_BUILD_ID ?? "dev";
  try {
    await navigator.serviceWorker.register(`/sw.js?v=${encodeURIComponent(build)}`, { scope: "/" });
    const { active } = await navigator.serviceWorker.ready;
    // Whatever this first visit has already loaded (their language, for one)
    // came down before the worker was there to keep it.
    const loaded = performance.getEntriesByType("resource").map((entry) => new URL(entry.name).pathname);
    active?.postMessage({ keep: loaded.filter((path) => path.startsWith("/_next/static/")) });
  } catch {
    // Offline support is a bonus; the app works without it.
  }
}

/**
 * Loads the person's saved data after the first render, keeps the language and
 * display preferences applied, keeps tabs in step, and turns on offline support.
 */
export function StoreBoot() {
  useEffect(() => {
    let cancelled = false;
    Promise.resolve(useApp.persist.rehydrate()).then(() => {
      if (cancelled) return;
      useApp.getState().prune();
      applyUiPrefs(useApp.getState().data.settings);
      void applyLanguage(useApp.getState().data.settings);
    });

    const unsubscribe = useApp.subscribe((state, prev) => {
      if (!useApp.persist.hasHydrated()) return;
      const { settings } = state.data;
      if (settings !== prev.data.settings) applyUiPrefs(settings);
      if (settings.language !== prev.data.settings.language) void applyLanguage(settings);
    });

    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) void useApp.persist.rehydrate();
    };
    window.addEventListener("storage", onStorage);
    // A language that couldn't be fetched without a connection can be now.
    const onOnline = () => void applyLanguage(useApp.getState().data.settings);
    window.addEventListener("online", onOnline);

    void registerServiceWorker();

    return () => {
      cancelled = true;
      unsubscribe();
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  return null;
}
