import { expect, test } from "@playwright/test";

test.use({ reducedMotion: "reduce" });

test("featured operations slider advances, filters, and opens a new case", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.addInitScript(() => localStorage.setItem("agentvault:tour-v1", "skipped"));
  await page.goto("/");
  const archive = page.getByRole("region", { name: /featured operations/i });
  const cards = archive.getByRole("list", { name: "Featured operation cards" });
  const next = archive.getByRole("button", { name: "Next operations" });
  const back = archive.getByRole("button", { name: "Previous operations" });
  await expect(cards.getByRole("link", { name: "The Glass Embassy" })).toHaveCount(1);
  await expect(cards.getByRole("link", { name: "The Midnight Dispatch" })).toHaveCount(1);
  await expect(cards.getByRole("link", { name: "The Silent Observatory" })).toHaveCount(1);
  const total = await cards.getByRole("listitem").count();
  expect(total).toBeGreaterThanOrEqual(6);
  await expect(back).toBeDisabled();
  await next.click();
  await expect(archive.getByText(`2–4 of ${total}`)).toBeVisible();
  await cards.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(archive.getByText(`1–3 of ${total}`)).toBeVisible();

  await archive.getByRole("button", { name: "Advanced", exact: true }).click();
  await expect(cards.getByRole("listitem")).toHaveCount(2);
  await expect(cards.getByRole("link", { name: "The Silent Observatory" })).toBeVisible();
  await cards.getByRole("link", { name: "The Silent Observatory" }).click();
  await expect(page).toHaveURL(/\/operations\/the-silent-observatory$/);
  await expect(page.getByRole("heading", { name: "The Silent Observatory" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Operations" }))
    .toHaveAttribute("aria-current", "page");
  expect(pageErrors).toEqual([]);
});

test("mobile header closes with Escape and the archive scrolls within the page width", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.setItem("agentvault:tour-v1", "skipped"));
  await page.goto("/");
  const menu = page.getByLabel("Open navigation");
  await menu.click();
  const nav = page.getByRole("navigation", { name: "Mobile navigation" });
  await expect(nav.getByRole("link", { name: "Operations" })).toBeVisible();
  await nav.getByRole("link", { name: "Operations" }).focus();
  await page.keyboard.press("Escape");
  await expect(nav).toBeHidden();
  await expect(menu).toBeFocused();

  const archive = page.getByRole("region", { name: /featured operations/i });
  const cards = archive.getByRole("list", { name: "Featured operation cards" });
  const total = await cards.getByRole("listitem").count();
  await archive.getByRole("button", { name: "Next operations" }).click();
  await expect.poll(() => cards.evaluate(track => track.scrollLeft)).toBeGreaterThan(0);
  await expect(archive.getByText(`2 of ${total}`, { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});


test("saves cookie preferences and loads the bottom-right live chat after consent", async ({ page }) => {
  let widgetRequests = 0;
  await page.route("https://embed.tawk.to/**", async route => {
    widgetRequests++;
    await route.fulfill({
      contentType: "application/javascript",
      body: "window.Tawk_API.onLoad();",
      headers: { "access-control-allow-origin": "*" },
    });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/points");
  const preferences = page.getByRole("region", { name: "Cookie preferences" });
  await preferences.getByRole("button", { name: "Essential only" }).click();
  await expect(preferences).toBeHidden();
  await page.reload();
  await expect(preferences).toBeHidden();
  const launcher = page.getByRole("button", { name: "Live chat", exact: true });
  const position = await launcher.boundingBox();
  expect(position?.x).toBeGreaterThan(195);
  expect(position?.y).toBeGreaterThan(700);
  await launcher.click();
  const panel = page.getByRole("region", { name: "Live chat support" });
  await expect(panel).toBeVisible();
  expect(widgetRequests).toBe(0);
  await panel.getByRole("button", { name: "Start chat" }).click();
  await expect(launcher).toBeHidden();
  expect(widgetRequests).toBe(1);
});
