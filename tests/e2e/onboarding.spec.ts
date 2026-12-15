import { expect, test } from "@playwright/test";

test("visitor can skip, restart, navigate with the keyboard, and finish the spotlight tour", async ({ page }) => {
  await page.goto("/");
  const offer = page.getByRole("complementary", { name: "New recruit detected" });
  await expect(offer).toBeVisible();
  await offer.getByRole("button", { name: "Skip for now" }).click();
  await expect(offer).toHaveCount(0);
  await page.reload();
  await expect(offer).toHaveCount(0);
  await page.goto("/tour");
  await page.getByRole("link", { name: "Begin tour" }).click();
  const dialog = page.getByRole("dialog");
  const heading = dialog.getByRole("heading");
  await expect(heading).toHaveText("Welcome to Headquarters");
  await expect(heading).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(heading).toHaveText("Operations map");
  await dialog.getByRole("button", { name: "Previous" }).click();
  await expect(heading).toHaveText("Welcome to Headquarters");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await page.goto("/tour");
  await page.getByRole("link", { name: "Begin tour" }).click();
  await expect(heading).toHaveText("Welcome to Headquarters");
  for (let step = 0; step < 6; step++) await dialog.getByRole("button", { name: "Next" }).click();
  await expect(heading).toHaveText("Begin your first operation");
  await dialog.getByRole("link", { name: "Play free mission" }).click();
  await expect(page).toHaveURL(/\/demo$/);
  expect(await page.evaluate(() => localStorage.getItem("agentvault:tour-v1"))).toBe("completed");
});

test("guest training requires the evidence and correct answers, saves progress, and supports replay or skip", async ({ page }) => {
  await page.goto("/training");
  await page.getByRole("button", { name: "Acknowledge briefing" }).click();
  await page.getByRole("button", { name: "Open relay log" }).click();
  await expect(page.getByText("Recovered routing label", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Mark evidence inspected" }).click();
  await page.getByLabel("Decoded callsign").fill("wrong");
  await page.getByRole("button", { name: "Submit solution" }).click();
  await expect(page.getByText("That answer doesn’t match", { exact: false })).toBeVisible();
  await page.getByLabel("Decoded callsign").fill("orbit");
  await page.getByRole("button", { name: "Submit solution" }).click();
  await expect(page.getByLabel("Final access code")).toBeVisible();
  await page.reload();
  await page.getByLabel("Final access code").fill("ORBIT-04");
  await page.getByRole("button", { name: "Submit solution" }).click();
  await expect(page.getByText("Your full training report was accepted.", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Restart training" }).click();
  await page.getByRole("button", { name: "Skip module" }).click();
  await expect(page.getByText("Module skipped.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Evidence inspection", exact: true })).toBeVisible();
});

test("briefing catalogue filters difficulty and preserves legacy URLs", async ({ page }) => {
  await page.goto("/missions");
  await expect(page).toHaveURL(/\/operations$/);
  await page.getByRole("button", { name: "Advanced", exact: true }).click();
  await expect(page.getByRole("button", { name: "Map marker for Blackout Protocol" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Map marker for The Missing Agent" })).toHaveCount(0);
  await page.getByRole("region", { name: "Selected operation" }).getByRole("link", { name: "Open briefing" }).click();
  await expect(page.getByRole("heading", { name: "Objectives" })).toBeVisible();
  await page.goto("/terms");
  await expect(page.getByRole("main").getByText("HARDOVIK RECOIL LTD", { exact: true })).toBeVisible();
  await expect(page.getByRole("main").getByText("LS1 2HL", { exact: true })).toBeVisible();
});
