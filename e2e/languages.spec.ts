import { readFileSync } from "node:fs";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { child, person, saved, seed } from "./seed";

const LANGS = ["es", "fr", "pt", "it", "de"] as const;
type Lang = (typeof LANGS)[number];

const dictionaries = Object.fromEntries(
  LANGS.map((l) => [l, JSON.parse(readFileSync(join(__dirname, `../src/lib/i18n/${l}.json`), "utf8")) as Record<string, string>]),
) as Record<Lang, Record<string, string>>;

/** What the app says in this language, looked up by its English. */
const say = (lang: Lang, english: string) => {
  const words = dictionaries[lang][english];
  if (!words) throw new Error(`No ${lang} for “${english}”`);
  return words;
};

const inLanguage = (lang: Lang, data: Record<string, unknown> = {}) => ({ settings: { language: lang }, ...data });
const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).first().click();

test.describe("someone whose browser is in Spanish", () => {
  test.use({ locale: "es-MX" });

  test("is met in Spanish, can choose French, and sets up and talks in it", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", /^es/);
    await expect(page.getByRole("heading", { level: 1, name: say("es", "Let me finish") })).toBeVisible();

    await page.getByRole("combobox", { name: say("es", "Language") }).selectOption("fr");
    await expect(page.locator("html")).toHaveAttribute("lang", /^fr/);
    await expect(page.getByRole("heading", { level: 1, name: say("fr", "Let me finish") })).toBeVisible();
    // The page is drawn afresh in French, and a keyboard is still where it was.
    await expect(page.getByRole("combobox", { name: say("fr", "Language") })).toBeFocused();

    await page
      .getByRole("link", { name: say("fr", "Start as a guest") })
      .first()
      .click();
    await page.getByRole("radio", { name: new RegExp(`^${say("fr", "An adult")}`) }).check();
    await page.getByRole("checkbox").first().check();
    await press(page, say("fr", "Continue"));
    await press(page, say("fr", "Continue"));
    await page.getByRole("radio", { name: new RegExp(`^${say("fr", "Type")}`) }).check();
    await press(page, say("fr", "Continue"));
    await press(page, say("fr", "Look around first"));
    await expect(page.getByRole("heading", { level: 2, name: say("fr", "Today") })).toBeVisible();

    await page.goto("/talk/session?scenario=coffee-order");
    await press(page, say("fr", "Start the conversation"));
    await expect(page.getByText(say("fr", "Hi there! What can I get for you?"))).toBeVisible();
    await page.getByRole("textbox").fill("Un café, s’il vous plaît");
    await press(page, say("fr", "I’m finished"));
    await expect(page.getByText(say("fr", "Sure. What size would you like? Small, medium or large?"))).toBeVisible();
    // What the person said is theirs, exactly as they said it.
    await expect(page.getByText("Un café, s’il vous plaît")).toBeVisible();
  });
});

test("the language can be changed in settings, and stays changed", async ({ page }) => {
  await seed(page, person());
  await page.goto("/settings");
  await page.getByRole("combobox", { name: "Language" }).selectOption("de");
  await expect(page.getByRole("heading", { level: 1, name: say("de", "Settings") })).toBeVisible();
  await expect.poll(() => saved(page)).toContain('"language":"de"');

  await page.goto("/talk");
  await expect(page.locator("html")).toHaveAttribute("lang", /^de/);
  await expect(page).toHaveTitle(`${say("de", "Talk")} · Let Me Finish`);
  await expect(page.getByRole("link", { name: say("de", "Ordering a coffee") })).toBeVisible();
  // What they wrote before is still in their own words.
  await page.goto("/journeys");
  await expect(page.getByText("Ask a question in the seminar").first()).toBeVisible();
});

for (const lang of LANGS) {
  test(`${lang}: a scene is spoken in the language from the first line to the last`, async ({ page }) => {
    await seed(page, person(inLanguage(lang)));
    await page.goto("/talk/session?scenario=coffee-order");
    await press(page, say(lang, "Start the conversation"));
    const english = [
      "Hi there! What can I get for you?",
      "Sure. What size would you like? Small, medium or large?",
      "And is that to have in, or to take away?",
    ];
    for (const line of english) {
      await expect(page.getByText(say(lang, line))).toBeVisible();
      await expect(page.getByText(line)).toHaveCount(0);
      await page.getByRole("textbox").fill("…");
      await press(page, say(lang, "I’m finished"));
    }
    await press(page, say(lang, "End"));
    await expect(page.getByRole("heading", { level: 1, name: say(lang, "You saw it through") })).toBeVisible();
  });

  test(`${lang}: a child’s screens are in the language, and pass the accessibility checks`, async ({ page }) => {
    await seed(page, child(inLanguage(lang)));
    await page.goto("/home");
    await expect(
      page.getByRole("heading", { level: 1, name: say(lang, "Hello, {name}!").replace("{name}", "Noor") }),
    ).toBeVisible();
    await page.goto("/talk/session?scenario=playground-hello");
    await press(page, say(lang, "Let’s go!"));
    await expect(page.getByText(say(lang, "Hi! I’m Mia. What’s your name?"))).toBeVisible();
    const { violations } = await new AxeBuilder({ page: page as never })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
  });
}
