import { expect, test } from "@playwright/test";
import { person, saved, seed } from "./seed";

test("first session without a voice sample, then a typed conversation that waits", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByRole("link", { name: "Start as a guest" }).first().click();
  await page.getByRole("radio", { name: /An adult/ }).check();
  await page.getByLabel(/practice companion/).check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("radio", { name: /^Type/ }).check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Look around first" }).click();
  await expect(page.getByRole("heading", { name: /Good (morning|afternoon|evening)|Still up/ })).toBeVisible();

  await page.goto("/talk/session?scenario=coffee-order");
  await page.getByRole("button", { name: "Start the conversation" }).click();
  await page.getByRole("textbox").fill("A flat white please");
  // Waiting does not send anything: the partner only replies after "I'm finished".
  await page.waitForTimeout(1500);
  await expect(page.getByText("What size would you like")).toHaveCount(0);
  await page.getByRole("button", { name: "I’m finished" }).click();
  await expect(page.getByText("What size would you like")).toBeVisible();
});

test("keyboard-only: skip link and main navigation", async ({ page }) => {
  await page.goto("/support");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to main content" })).toBeFocused();
});

test("crisis support is there before any setting up", async ({ page }) => {
  await page.goto("/support");
  await expect(page.getByRole("heading", { level: 1, name: /^Support/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /low or in crisis/ })).toBeVisible();
  await expect(page).toHaveURL(/\/support$/);
});

test("a short day can be finished, and its conversation counts by itself", async ({ page }) => {
  const steps = { checkin: "done", exercise: "done", talk: "todo", plan: "todo", reflect: "todo" };
  const d = new Date();
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  await seed(page, person({ daily: [{ id: "d", day, length: "short", steps, startedAt: d.toISOString() }] }));
  await page.goto("/home");
  await page.getByRole("link", { name: "Choose a scene" }).click();
  await page.getByRole("link", { name: /Ordering a coffee/ }).click();
  await page.getByRole("button", { name: "Start the conversation" }).click();
  await page.getByRole("textbox").fill("A flat white please");
  await page.getByRole("button", { name: "I’m finished" }).click();
  await expect(page.getByText("What size would you like")).toBeVisible();
  await page.getByRole("button", { name: "End", exact: true }).click();
  await expect(page.getByRole("heading", { name: "You saw it through" })).toBeInViewport();
  await page.getByRole("button", { name: "Done" }).click();
  await page.waitForURL("**/home");
  await expect.poll(() => saved(page)).toContain('"completedAt"');
});

test("a kept conversation can be read again, and deleted", async ({ page }) => {
  await seed(page, person());
  await page.goto("/progress");
  await page.getByRole("link", { name: /Booking an appointment by phone/ }).click();
  await expect(page.getByText("I’d like to book a check-up, please.")).toBeVisible();
  await page.getByRole("button", { name: "Delete this conversation" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /Delete/ })
    .click();
  await page.waitForURL("**/progress");
  expect(await saved(page)).not.toContain("check-up");
});

test("personal words are kept and sit beside the conversation", async ({ page }) => {
  await seed(page, person());
  await page.goto("/practice/words");
  await page.getByLabel("Add it here").fill("Cappuccino");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByText("Cappuccino")).toBeVisible();
  await page.goto("/talk/session?scenario=coffee-order");
  await page.getByRole("button", { name: "Start the conversation" }).click();
  await page.getByRole("button", { name: "Notes" }).click();
  await expect(page.getByRole("dialog").getByText("Cappuccino")).toBeVisible();
});

test("a lesson starts you at the top of each part, and remembers what you thought", async ({ page }) => {
  await seed(page, person());
  await page.goto("/practice/view?id=disclosure");
  await page.getByRole("button", { name: "Begin" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await expect(page.getByText("Step 1 of 3")).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();
  // Between steps the button stays put, so a keyboard can carry straight on.
  await expect(page.getByRole("button", { name: "Next" })).toBeFocused();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "I’m finished" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "How was that?" })).toBeFocused();
  await page.getByRole("button", { name: "Useful" }).click();
  await expect.poll(() => saved(page)).toContain('"verdict":"useful"');
});

test("the card shows the person’s own words", async ({ page }) => {
  await seed(page, person());
  await page.goto("/card");
  await expect(page.getByText(/I stammer, so I may take a moment/)).toBeVisible();
  await page.getByRole("button", { name: "Change the words" }).click();
  await page.getByRole("textbox").fill("I stutter. Give me a minute.");
  await page.getByRole("button", { name: "Save" }).click();
  await page.reload();
  await expect(page.getByText("I stutter. Give me a minute.")).toBeVisible();
});

test("importing asks before it replaces anything, and refuses files that aren’t exports", async ({ page }) => {
  await seed(page, person());
  await page.goto("/settings");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Export everything" }).click(),
  ]);
  const path = await download.path();
  const input = page.getByLabel("Choose an export file");

  await input.setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from('{"hello":1}') });
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(await saved(page)).toContain("Amara");

  await page.getByLabel(/What should we call you/).fill("Someone else");
  await expect.poll(() => saved(page)).toContain("Someone else");
  await input.setInputFiles(path);
  await expect(page.getByRole("heading", { name: "Replace what’s here?" })).toBeVisible();
  expect(await saved(page)).toContain("Someone else");
  await page.getByRole("button", { name: "Replace it" }).click();
  await expect.poll(() => saved(page)).toContain("Amara");
  expect(await saved(page)).not.toContain("Someone else");
});

test("old addresses still work, and unknown ones say so", async ({ page }) => {
  await seed(page, person());
  await page.goto("/today");
  await expect(page).toHaveURL(/\/home$/);
  await page.goto("/library");
  await expect(page).toHaveURL(/\/practice\?view=library$/);
  const missing = await page.goto("/nowhere");
  expect(missing?.status()).toBe(404);
  await expect(page.getByRole("link").first()).toBeVisible();
});

test("privacy controls: export and delete everything", async ({ page }) => {
  const now = new Date().toISOString();
  await seed(page, person({ goals: [{ id: "g", text: "ring the GP", createdAt: now, updatedAt: now, status: "active" }] }));
  await page.goto("/settings");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Export everything" }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/let-me-finish-export/);
  await page.getByRole("button", { name: "Delete everything" }).click();
  await page.getByRole("button", { name: "Delete it all" }).click();
  await page.waitForURL("**/");
  // A fresh, empty default may be written on reload; the person's data must be gone.
  const left = await saved(page);
  expect(left).not.toContain("ring the GP");
  expect(left).not.toContain("Amara");
});
