import { expect, test } from "@playwright/test";
import { person, seed } from "./seed";

test("works without a connection, on screens never opened before", async ({ page, context }) => {
  await seed(page, person());
  await page.goto("/home");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)), { timeout: 30_000 }).toBe(true);
  await context.setOffline(true);

  await page.goto("/progress/view?id=r1");
  await expect(page.getByText("I’d like to book a check-up, please.")).toBeVisible();
  await page.goto("/support");
  await expect(page.getByRole("heading", { name: /low or in crisis/ })).toBeVisible();

  await page.goto("/talk/session?scenario=coffee-order");
  await page.getByRole("button", { name: "Start the conversation" }).click();
  await page.getByRole("textbox").fill("A flat white please");
  await page.getByRole("button", { name: "I’m finished" }).click();
  await expect(page.getByText("What size would you like")).toBeVisible();

  // Addresses can carry a person's own ids, so they are never stored.
  const urls = await page.evaluate(async () => {
    const all: string[] = [];
    for (const name of await caches.keys()) for (const r of await (await caches.open(name)).keys()) all.push(r.url);
    return all;
  });
  expect(urls.filter((u) => /[?&]id=|\/api\//.test(u))).toEqual([]);
});
