import { expect, test, type Page } from "@playwright/test";
import { child, person, saved, seed } from "./seed";

const press = (page: Page, name: string | RegExp) => page.getByRole("button", { name }).click();

/** Take turns, saying nothing the app could hear, until the partner says goodbye. */
async function talkToTheEnd(page: Page) {
  const finished = page.getByRole("button", { name: "I’m finished" });
  const skip = page.getByRole("button", { name: /^Skip/ });
  const done = page.getByRole("button", { name: "All done" });
  await expect(async () => {
    if (await skip.isVisible()) await skip.click({ timeout: 500 });
    if (await finished.isVisible()) await finished.click({ timeout: 500 });
    await expect(done).toBeVisible({ timeout: 100 });
  }).toPass({ timeout: 20_000 });
}

test("a grown-up sets it up, and a child talks a scene through to the end", async ({ page }) => {
  await page.goto("/start");
  await page.getByRole("radio", { name: /A child, with a grown-up/ }).check();
  await page.getByLabel(/practice companion/).check();
  // Not without a grown-up saying so.
  await expect(page.getByRole("button", { name: "Continue" })).toBeDisabled();
  await page.getByLabel(/parent or carer/).check();
  await press(page, "Continue");
  await page.getByLabel(/What should we call them/).fill("Noor");
  await page.getByLabel(/Where are you/).selectOption({ label: "United Kingdom" });
  await press(page, "Continue");
  await press(page, "Try the first one together");

  await press(page, "Let’s go!");
  await expect(page.getByText("Hi! I’m Mia. What’s your name?")).toBeVisible();
  // There is nowhere to type, and nothing that listens.
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await expect(page.getByText(/microphone/i)).toHaveCount(0);
  await talkToTheEnd(page);
  await expect(page.getByText("The end!")).toBeVisible();
  await press(page, "All done");

  await expect(page.getByRole("heading", { level: 1, name: "All done!" })).toBeFocused();
  await expect(page.getByText(/You took 4 turns/)).toBeVisible();
  await press(page, "Hard");
  await expect(page.getByText(/Would you like to talk to a grown-up about it/)).toBeVisible();
  await expect.poll(() => saved(page)).toContain('"felt":"hard"');
  await page.getByRole("link", { name: "Help", exact: true }).click();
  await expect(page.getByText("Childline")).toBeVisible();

  await page.goto("/home");
  await expect(page.getByRole("heading", { level: 1, name: "Hello, Noor!" })).toBeVisible();
});

test("having another go starts the scene from the beginning", async ({ page }) => {
  await seed(page, child());
  await page.goto("/talk/session?scenario=game-alien");
  await press(page, "Let’s go!");
  await talkToTheEnd(page);
  await press(page, "All done");
  await press(page, "Again");
  await expect(page.getByRole("heading", { level: 1, name: "Zib’s questions" })).toBeVisible();
  await press(page, "Let’s go!");
  await expect(page.getByText(/what is a banana/)).toBeVisible();
});

test("a story can be read page by page, and back again", async ({ page }) => {
  await seed(page, child());
  await page.goto("/practice");
  await page.getByRole("link", { name: "What is stammering?" }).click();
  await expect(page.getByText(/Hello, I’m Dot!/)).toBeVisible();
  for (let i = 0; i < 4; i++) await press(page, "Next");
  await expect(page.getByText(/Your words are worth waiting for/)).toBeVisible();
  await press(page, "From the beginning");
  await expect(page.getByText(/Hello, I’m Dot!/)).toBeVisible();
  await press(page, "Next");
  await press(page, "Back a page");
  await expect(page.getByText(/Hello, I’m Dot!/)).toBeVisible();
});

test("the settings sit behind a question for grown-ups", async ({ page }) => {
  await seed(page, child());
  await page.goto("/settings");
  await expect(page.getByRole("button", { name: "Delete everything" })).toHaveCount(0);
  const answer = async (off: number) => {
    const box = page.getByLabel(/What is \d × \d\?/);
    const [a, b] = (await page.getByText(/What is \d × \d\?/).innerText()).match(/\d/g)!.map(Number);
    await box.fill(String(a * b + off));
    await press(page, "Go in");
  };
  await answer(1);
  await expect(page.getByText("Not quite. Here’s another one.")).toBeVisible();
  await answer(0);
  await expect(page.getByRole("heading", { name: "What helps" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Delete everything" })).toBeVisible();
  // The AI partner and the microphone aren't offered here at all.
  await expect(page.getByRole("switch", { name: /AI|microphone/i })).toHaveCount(0);
});

test("what is only for older people stays closed to a child", async ({ page }) => {
  await seed(page, { ...person(), ...child(), scenes: [], savedModuleIds: [] });
  for (const path of ["/journeys", "/progress", "/practice/words", "/talk/scene", "/card"]) {
    await page.goto(path);
    await expect(page.getByRole("link").first()).toBeVisible();
    await expect(page.getByRole("textbox"), path).toHaveCount(0);
    await expect(page.getByText("Ask a question in the seminar"), path).toHaveCount(0);
  }
  await page.goto("/talk/session?scenario=job-interview");
  await expect(page.getByRole("heading", { level: 1, name: "That one isn’t here" })).toBeVisible();
});
