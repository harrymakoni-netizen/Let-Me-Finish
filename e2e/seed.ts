import type { Page } from "@playwright/test";

const KEY = "lmf:data:v1";

const daysAgo = (days: number) => {
  const t = new Date();
  t.setDate(t.getDate() - days);
  return t.toISOString();
};
const day = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Someone who has been using the app for a while: something on every screen. */
export function person(overrides: Record<string, unknown> = {}) {
  const now = daysAgo(0);
  return {
    schema: 1,
    createdAt: daysAgo(40),
    onboardedAt: daysAgo(40),
    ageConfirmedAt: daysAgo(40),
    profile: {
      preferredName: "Amara",
      term: "stammer",
      goalIds: ["phone"],
      situationIds: ["phone_calls"],
      experienceIds: [],
      mode: "text",
      sessionLength: "short",
      region: "uk",
      personalWords: [{ id: "w1", text: "Peckham Rye, please", kind: "phrase", addedAt: now }],
    },
    consents: [{ id: "t", purpose: "transcripts", version: "2026-11-09", grantedAt: daysAgo(39) }],
    checkIns: [9, 5, 2].map((d, i) => ({
      id: `c${i}`,
      at: daysAgo(d),
      ratings: { confidence: 2 + i, participation: 3, effort: 4 - i, avoidance: 3 },
    })),
    roleplays: [
      {
        id: "r1",
        scenarioId: "phone-appointment",
        title: "Booking an appointment by phone",
        mode: "text",
        partner: "scripted",
        startedAt: daysAgo(3),
        endedAt: daysAgo(3),
        userTurns: 1,
        consentSnapshot: {},
        note: "Said my whole name.",
        transcript: [
          { id: "a", role: "partner", text: "Good morning, Riverside Dental.", at: now },
          { id: "b", role: "user", text: "I’d like to book a check-up, please.", at: now },
        ],
      },
    ],
    journeys: [
      {
        id: "j1",
        title: "Ask a question in the seminar",
        scenarioId: "seminar-question",
        targetDate: day(),
        stage: "rehearse",
        createdAt: daysAgo(6),
        updatedAt: daysAgo(4),
        plan: { message: "Ask how the study was replicated.", why: "", prediction: "", supports: ["pause"] },
        rehearsalIds: ["r1"],
      },
    ],
    savedModuleIds: ["disclosure"],
    ...overrides,
  };
}

/** A child who has been here before, and the grown-up who set it up. */
export function child(overrides: Record<string, unknown> = {}) {
  return {
    schema: 1,
    createdAt: daysAgo(4),
    onboardedAt: daysAgo(4),
    ageConfirmedAt: daysAgo(4),
    grownUpAt: daysAgo(4),
    profile: { ageGroup: "child", preferredName: "Noor", term: "stammer", mode: "aloud", region: "uk" },
    consents: [{ id: "c", purpose: "core", version: "2026-12-24", grantedAt: daysAgo(4) }],
    roleplays: [
      {
        id: "k1",
        scenarioId: "game-rather",
        title: "Would you rather?",
        mode: "aloud",
        partner: "scripted",
        startedAt: daysAgo(1),
        endedAt: daysAgo(1),
        userTurns: 5,
        consentSnapshot: {},
        felt: "good",
      },
    ],
    ...overrides,
  };
}

/** Recordings are played eight times as fast, so that tests needn't sit through them. */
export async function hurry(page: Page) {
  await page.addInitScript(() => {
    const rate = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, "playbackRate")!;
    Object.defineProperty(HTMLMediaElement.prototype, "playbackRate", {
      get: rate.get,
      set(value: number) {
        rate.set!.call(this, value * 8);
      },
    });
  });
}

/** Puts data in the browser before the first page loads, and leaves later saves alone. */
export async function seed(page: Page, data: Record<string, unknown>) {
  await hurry(page);
  await page.addInitScript(
    ([key, value]) => {
      if (sessionStorage.getItem("seeded")) return;
      sessionStorage.setItem("seeded", "1");
      localStorage.setItem(key, value);
    },
    [KEY, JSON.stringify({ version: 1, state: { data } })] as const,
  );
}

export const saved = (page: Page) => page.evaluate((key) => localStorage.getItem(key) ?? "", KEY);
