import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { child, person, seed } from "./seed";

const PUBLIC = ["/", "/privacy", "/start", "/support"];
const SCREENS = [
  "/home",
  "/talk",
  "/talk/scene",
  "/talk/session?scenario=coffee-order",
  "/practice",
  "/practice?view=library",
  "/practice/view?id=disclosure",
  "/practice/words",
  "/journeys",
  "/journeys/view?id=j1",
  "/progress",
  "/progress/view?id=r1",
  "/settings",
  "/support",
  "/card",
];

/** The same addresses can hold something quite different for a child. */
const FOR_CHILDREN = [
  "/home",
  "/talk",
  "/talk/session?scenario=playground-hello",
  "/practice",
  "/practice/view?id=what-is-it",
  "/support",
  "/settings",
];

async function expectAccessible(page: Page) {
  const r = await new AxeBuilder({ page: page as never }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
}

async function open(page: Page, path: string) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeAttached();
}

// Before any setting up, the theme follows the device.
for (const colorScheme of ["light", "dark"] as const) {
  for (const path of PUBLIC) {
    test(`accessible before setting up, on a ${colorScheme} device: ${path}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await open(page, path);
      await expectAccessible(page);
    });
  }
}

for (const theme of ["light", "dark"]) {
  for (const path of SCREENS) {
    test(`accessible in ${theme}: ${path}`, async ({ page }) => {
      await seed(page, person({ settings: { theme } }));
      await open(page, path);
      await expectAccessible(page);
    });
  }

  for (const path of FOR_CHILDREN) {
    test(`accessible to a child in ${theme}: ${path}`, async ({ page }) => {
      await seed(page, child({ settings: { theme } }));
      await open(page, path);
      await expectAccessible(page);
    });
  }

  test(`accessible to a child in ${theme}: a scene, start to finish`, async ({ page }) => {
    await seed(page, child({ settings: { theme } }));
    await open(page, "/talk/session?scenario=join-a-game");
    await page.getByRole("button", { name: "Let’s go!" }).click();
    await expect(page.getByRole("button", { name: "I’m finished" })).toBeVisible();
    await expectAccessible(page);
    await page.getByRole("button", { name: "Pause" }).click();
    await expectAccessible(page);
    await page.getByRole("button", { name: "Carry on" }).click();
    await page.getByRole("button", { name: "I’m finished" }).click();
    await expect(page.getByText("What do you want to be?")).toBeVisible();
    await page.getByRole("button", { name: "Stop", exact: true }).click();
    await page.getByRole("button", { name: "Hard" }).click();
    await expectAccessible(page);
  });

  test(`accessible in ${theme}: a conversation, start to finish`, async ({ page }) => {
    await seed(page, person({ settings: { theme } }));
    await open(page, "/talk/session?scenario=coffee-order");
    await page.getByRole("button", { name: "Start the conversation" }).click();
    await page.getByRole("textbox").fill("A flat white please");
    await expectAccessible(page);
    await page.getByRole("button", { name: "I’m finished" }).click();
    await expect(page.getByText("What size would you like")).toBeVisible();
    await page.getByRole("button", { name: "Pause" }).click();
    await expectAccessible(page);
    await page.getByRole("button", { name: "End", exact: true }).click();
    await expect(page.getByRole("heading", { name: "You saw it through" })).toBeVisible();
    await expectAccessible(page);
  });
}

for (const [who, path] of [...SCREENS.map((p) => [person, p] as const), ...FOR_CHILDREN.map((p) => [child, p] as const)]) {
  test(`fits a small phone at the largest text size, for a ${who.name}: ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await seed(page, who({ settings: { theme: "light", fontScale: 1.5 } }));
    await open(page, path);
    // The test means nothing unless the larger size is really on.
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe("24px");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}

test("a filled control still looks filled when the system chooses the colours", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active", colorScheme: "light" });
  await seed(page, person());
  await open(page, "/talk/session?scenario=coffee-order");
  const start = page.getByRole("button", { name: "Start the conversation" });
  await expect(start).toHaveCSS("background-color", "rgb(0, 0, 0)");
  await expect(start).toHaveCSS("color", "rgb(255, 255, 255)");
});
