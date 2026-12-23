import { expect, test, type Page } from "@playwright/test";
import { person, saved, seed } from "./seed";

/** Someone who practises out loud, in a browser whose speech recogniser is played by the test. */
async function speaking(page: Page) {
  const base = person();
  const voice = { id: "v", purpose: "voice", version: "2026-11-09", grantedAt: new Date().toISOString() };
  await seed(page, { ...base, profile: { ...base.profile, mode: "voice" }, consents: [...base.consents, voice] });
  await page.addInitScript(() => {
    class Recogniser {
      onstart?: () => void;
      onaudiostart?: () => void;
      onend?: () => void;
      onresult?: (e: unknown) => void;
      constructor() {
        Object.assign(window, { recogniser: this });
      }
      start() {
        setTimeout(() => (this.onstart?.(), this.onaudiostart?.()), 5);
      }
      stop() {
        setTimeout(() => this.onend?.(), 5);
      }
      abort() {
        this.stop();
      }
    }
    Object.assign(window, { SpeechRecognition: Recogniser, webkitSpeechRecognition: Recogniser });
  });
}

const say = (page: Page, transcript: string) =>
  page.evaluate((words) => {
    const result = Object.assign([{ transcript: words, confidence: 1 }], { isFinal: true });
    (window as unknown as { recogniser: { onresult(e: unknown): void } }).recogniser.onresult({
      resultIndex: 0,
      results: [result],
    });
  }, transcript);

/** A plain press. Playwright's own click can scroll first, which would hide what these tests look for. */
async function press(page: Page, name: string) {
  const box = (await page.getByRole("button", { name, exact: true }).boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

/** Does this sit clear of the bar above and the turn panel below? */
const clear = (page: Page, selector: string) =>
  page.evaluate((s) => {
    const [bar, panel, it] = ["header", "[data-turn-panel]", s].map((q) => document.querySelector(q)!.getBoundingClientRect());
    return it.top >= bar.bottom - 1 && it.bottom <= panel.top + 1;
  }, selector);

const NEWEST = "[role=log] > :last-child";

test("a spoken turn waits through silence, and pausing never hides what was said to you", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await speaking(page);
  await page.goto("/talk/session?scenario=seminar-question");
  await press(page, "Start the conversation");
  await expect(page.getByText("Your turn. Listening for as long as you need.")).toBeVisible();
  await say(page, "I wanted to ask how the study was carried out, and who took part");
  await page.waitForTimeout(1500);
  await expect(page.getByText("That’s a good question")).toHaveCount(0);

  await press(page, "I’m finished");
  await expect(page.getByText("That’s a good question")).toBeVisible();
  await expect.poll(() => clear(page, NEWEST)).toBe(true);
  await press(page, "Pause");
  await expect(page.getByText("Paused. The microphone is off.")).toBeVisible();
  await press(page, "Resume");
  await expect.poll(() => clear(page, NEWEST)).toBe(true);
});

test("a slow connection never makes a browser that can listen look like one that can’t", async ({ page }) => {
  await page.route("**/api/v1/status", () => {}); // never answers
  await speaking(page);
  await page.goto("/talk/session?scenario=coffee-order");
  await expect(page.getByRole("button", { name: "Start the conversation" })).toBeVisible();
  await expect(page.getByText(/can’t turn speech into text/)).toHaveCount(0);
  await press(page, "Start the conversation");
  await expect(page.getByText("Your turn. Listening for as long as you need.")).toBeVisible();
});

test("on a phone on its side, you can read the question while you answer it", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await speaking(page);
  await page.goto("/talk/session?scenario=seminar-question");
  await expect(page.getByRole("button", { name: "Start the conversation" })).toBeInViewport({ ratio: 1 });
  await press(page, "Start the conversation");
  await expect.poll(() => clear(page, NEWEST)).toBe(true);
  for (const name of ["I’m finished", "Pause", "End", "Type instead"])
    await expect(page.getByRole("button", { name, exact: true })).toBeInViewport({ ratio: 1 });
});

test("when someone may be in danger, the number to call stays on screen", async ({ page }) => {
  await speaking(page);
  await page.goto("/talk/session?scenario=seminar-question");
  await press(page, "Start the conversation");
  await expect(page.getByText("Your turn. Listening for as long as you need.")).toBeVisible();
  await say(page, "Honestly, I want to kill myself");
  await press(page, "I’m finished");
  const line = "[data-urgent]";
  await expect(page.locator(line)).toContainText("call 999 now");
  await expect.poll(() => clear(page, line)).toBe(true);
  await press(page, "Pause");
  await press(page, "Resume");
  await expect.poll(() => clear(page, line)).toBe(true);

  // Carrying on is allowed, and moves on.
  await page.getByRole("button", { name: "Type instead" }).click();
  await page.getByRole("textbox").fill("Thank you. Can we carry on?");
  await press(page, "I’m finished");
  await expect(page.locator(line)).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "You don’t have to carry this alone" })).toHaveCount(1);
  await expect.poll(() => clear(page, NEWEST)).toBe(true);
});

test("a dropped tab picks the conversation up where it was, or starts it again", async ({ page }) => {
  await seed(page, person());
  await page.goto("/talk/session?scenario=coffee-order");
  await page.getByRole("button", { name: "Start the conversation" }).click();
  await page.getByRole("textbox").fill("A flat white please");
  await page.getByRole("button", { name: "I’m finished" }).click();
  await expect(page.getByText("What size would you like")).toBeVisible();

  await page.reload();
  await expect(page.getByText("You were part-way through")).toBeVisible();
  await page.getByRole("button", { name: "Carry on" }).click();
  await expect(page.getByText("A flat white please")).toBeVisible();

  await page.reload();
  await page.getByRole("button", { name: "Start again" }).click();
  await expect(page.getByRole("textbox")).toBeVisible();
  await expect(page.getByText("A flat white please")).toHaveCount(0);
  // The first go is kept with their other conversations, under its own name.
  await page.goto("/progress");
  await expect(page.getByRole("link", { name: /Ordering a coffee/ })).toBeVisible();
  expect(await saved(page)).toContain("A flat white please");
});

test("a ringing call can be left unanswered", async ({ page }) => {
  await seed(page, person());
  await page.goto("/talk/session?scenario=incoming-call");
  await page.getByRole("button", { name: "Wait for the call" }).click();
  await expect(page.getByRole("button", { name: "Answer" })).toBeVisible();
  await page.getByRole("link", { name: "Not now" }).click();
  await expect(page).toHaveURL(/\/talk$/);
});

test("the card shows every word at once, whichever way up the phone is", async ({ page }) => {
  const base = person();
  const wordings = [
    undefined,
    "I stammer. Please give me a moment and let me finish what I’m saying. Thank you for waiting.",
    "I stammer. It may take me a little longer to say what I want to say, and I’d like to finish it myself. Please don’t guess my words. Thank you for waiting while I say it. It helps.",
  ];
  for (const cardText of wordings) {
    await page.addInitScript(
      (data) => localStorage.setItem("lmf:data:v1", data),
      JSON.stringify({ version: 1, state: { data: { ...base, profile: { ...base.profile, cardText } } } }),
    );
    for (const [width, height] of [
      [390, 844],
      [844, 390],
      [667, 330],
      [360, 640],
    ]) {
      await page.setViewportSize({ width, height });
      await page.goto("/card");
      await expect(page.getByText(/^I stammer/)).toBeVisible();
      const over = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
      expect(over, `${cardText?.length ?? "default"} characters at ${width}×${height}`).toBeLessThanOrEqual(0);
    }
  }
});
