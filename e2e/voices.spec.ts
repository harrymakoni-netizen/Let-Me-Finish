import { expect, test, type Page } from "@playwright/test";
import type { Accent } from "../src/lib/speech/accents";
import { clipId, type VoiceRole } from "../src/lib/speech/clips";
import { child, hurry, person, seed } from "./seed";

/** The recordings themselves, played by a real browser. */

interface Heard {
  /** How long each recording that was played to its end is, in seconds. */
  ended: number[];
  playing: boolean;
  /** What the device's own voice was asked to say. */
  device: string[];
}

/** Keeps a note of everything that makes a sound. */
async function listenIn(page: Page): Promise<{ fetched: string[]; heard: () => Promise<Heard> }> {
  const fetched: string[] = [];
  page.on("response", (res) => {
    const { pathname } = new URL(res.url());
    if (pathname.startsWith("/voice/") && res.ok()) fetched.push(pathname);
  });
  await page.addInitScript(() => {
    const heard: Heard = { ended: [], playing: false, device: [] };
    Object.assign(window, { heard });
    const players = new Set<HTMLMediaElement>();
    const { play } = HTMLMediaElement.prototype;
    HTMLMediaElement.prototype.play = function () {
      if (!players.has(this)) {
        players.add(this);
        // The twentieth of a second of silence that lets it play later isn't a recording.
        const real = () => this.duration > 0.2;
        this.addEventListener("playing", () => (heard.playing = real()));
        this.addEventListener("pause", () => (heard.playing = false));
        this.addEventListener("ended", () => real() && heard.ended.push(this.duration));
      }
      return play.call(this);
    };
    SpeechSynthesis.prototype.speak = function (utterance: SpeechSynthesisUtterance) {
      if (utterance.text.trim()) heard.device.push(utterance.text);
      setTimeout(() => utterance.dispatchEvent(new Event("end")), 20);
    };
  });
  return { fetched, heard: () => page.evaluate(() => (window as unknown as { heard: Heard }).heard) };
}

const clip = (accent: Accent, role: VoiceRole, line: string) => `/voice/${accent}/${clipId(role, line)}.mp3`;
const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const withVoice = (voice: Record<string, unknown>) => ({ settings: { voice } });

const HELLO = "Hi there! What can I get for you?";
const SIZE = "Sure. What size would you like? Small, medium or large?";

test("a partner speaks with a recorded voice, and the turn opens when they have finished", async ({ page }) => {
  await seed(page, person(withVoice({ accent: "en-GB" })));
  const { fetched, heard } = await listenIn(page);
  await page.goto("/talk/session?scenario=coffee-order");
  await press(page, "Start the conversation");
  await expect(page.getByRole("button", { name: "I’m finished" })).toBeVisible();
  const { ended, device } = await heard();
  expect(ended).toHaveLength(1);
  expect(ended[0]).toBeGreaterThan(1);
  expect(device).toEqual([]);
  expect(fetched).toContain(clip("en-GB", "man", HELLO));

  await page.getByRole("textbox").fill("A flat white please");
  await press(page, "I’m finished");
  await expect.poll(async () => (await heard()).ended.length).toBe(2);

  // Asked to say it again, he says two recordings: “Of course.”, and the line.
  await page.getByRole("textbox").fill("Sorry, could you repeat that?");
  await press(page, "I’m finished");
  await expect(page.getByText(`Of course. ${SIZE}`)).toBeVisible();
  await expect.poll(async () => (await heard()).ended.length).toBe(4);
  expect(fetched).toContain(clip("en-GB", "man", "Of course."));
  expect((await heard()).device).toEqual([]);
});

test("the moment someone takes their turn, the partner stops talking", async ({ page }) => {
  await seed(page, person());
  const { heard } = await listenIn(page);
  // As slow as it was recorded, to have time to interrupt.
  await page.addInitScript(() => {
    Object.defineProperty(HTMLMediaElement.prototype, "playbackRate", { get: () => 1, set: () => {} });
  });
  await page.goto("/talk/session?scenario=job-interview");
  await press(page, "Start the conversation");
  await expect.poll(async () => (await heard()).playing).toBe(true);
  await press(page, "Skip to my turn");
  expect(await heard()).toMatchObject({ playing: false, ended: [], device: [] });
  await expect(page.getByRole("button", { name: "I’m finished" })).toBeVisible();
});

test("settings let someone hear each accent before choosing it", async ({ page }) => {
  await seed(page, person());
  const { fetched, heard } = await listenIn(page);
  await page.goto("/settings");
  const sample = "Hello. Take all the time you need. I’ll wait until you’ve finished.";
  // The test browser is American.
  await expect(page.getByRole("radio", { name: "American" })).toBeChecked();
  await press(page, "Hear Sam");
  await expect.poll(async () => (await heard()).ended.length).toBe(1);
  await page.getByText("British", { exact: true }).click();
  await press(page, "Hear Priya");
  await expect.poll(async () => (await heard()).ended.length).toBe(2);
  expect(fetched).toEqual(expect.arrayContaining([clip("en-US", "man", sample), clip("en-GB", "woman", sample)]));
  expect((await heard()).device).toEqual([]);
});

test("someone who prefers their device’s own voice gets it, and no recordings", async ({ page }) => {
  await seed(page, person(withVoice({ natural: false })));
  const { fetched, heard } = await listenIn(page);
  await page.goto("/talk/session?scenario=coffee-order");
  await press(page, "Start the conversation");
  await expect(page.getByRole("button", { name: "I’m finished" })).toBeVisible();
  expect(await heard()).toMatchObject({ ended: [], device: ["Hi there!", "What can I get for you?"] });
  expect(fetched).toEqual([]);
});

test("nothing on a child’s screen speaks until it is tapped, and then all of it is read", async ({ page }) => {
  await seed(page, child());
  const { heard } = await listenIn(page);
  await page.goto("/practice/view?id=what-is-it");
  await expect(page.getByText(/Hello, I’m Dot!/)).toBeVisible();
  await page.waitForTimeout(1200);
  expect(await heard()).toEqual({ ended: [], playing: false, device: [] });
  await press(page, "Listen");
  await expect.poll(async () => (await heard()).ended.length).toBeGreaterThan(0);
  await expect(page.getByRole("button", { name: "Listen", exact: true })).toBeVisible();
  expect((await heard()).device).toEqual([]);
});

test("the front page is silent until someone asks to hear Sam", async ({ page }) => {
  await hurry(page);
  const { fetched, heard } = await listenIn(page);
  await page.goto("/");
  await page.waitForTimeout(1200);
  expect(fetched).toEqual([]);
  await page.getByRole("button", { name: /Hear Sam/ }).click();
  await expect.poll(async () => (await heard()).ended.length).toBe(1);
  expect(fetched).toEqual([clip("en-US", "man", HELLO)]);
});

test("a scene opened once can be heard again without a connection", async ({ page, context }) => {
  await seed(page, person());
  const { heard } = await listenIn(page);
  await page.goto("/home");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)), { timeout: 30_000 }).toBe(true);
  // Only its first screen: the rest is fetched while that is being read.
  await page.goto("/talk/session?scenario=coffee-order");
  const kept = () => page.evaluate(async () => (await (await caches.open("voices-1")).keys()).length);
  await expect.poll(kept).toBeGreaterThanOrEqual(10);
  await context.setOffline(true);

  await page.goto("/talk/session?scenario=coffee-order");
  await press(page, "Start the conversation");
  await expect(page.getByRole("button", { name: "I’m finished" })).toBeVisible();
  expect(await heard()).toMatchObject({ ended: [expect.any(Number)], device: [] });
});
