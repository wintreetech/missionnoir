import { expect, test, type Page } from "@playwright/test";

async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/hq$/);
}

test("public site, mission details, responsive layout, and the Points slider in both currencies", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/THE WORLD HAS\s*SECRETS\.\s*YOU HAVE MISSIONS\./);
  await expect(page.getByRole("link", { name: "Start free operation" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tactical operations map" })).toBeVisible();
  await page.getByRole("button", { name: "Skip for now" }).click();
  await page.getByRole("button", { name: "Map marker for The Missing Agent" }).click();
  const selected = page.getByRole("region", { name: "Selected operation" });
  await expect(selected.getByText("Locked", { exact: true })).toBeVisible();
  await selected.getByRole("link", { name: "Open briefing" }).click();
  await expect(page).toHaveURL(/\/operations\/the-missing-agent$/);
  await expect(page.getByRole("heading", { name: "The Missing Agent", level: 1 })).toBeVisible();
  await expect(page.getByText("20 Points", { exact: true })).toBeVisible();
  await page.goto("/credits");
  await expect(page).toHaveURL(/\/points$/);
  await expect(page).toHaveTitle(/Mission Noir/);
  const store = page.getByRole("form", { name: "Purchase Points" });
  const summary = store.getByRole("region", { name: "Purchase summary" });
  const slider = store.getByRole("slider", { name: "Points to purchase" });
  await expect(summary.getByText("Points selected")).toBeVisible();
  await expect(summary.getByText("Total to pay")).toBeVisible();
  await expect(store.getByText("You choose")).toHaveCount(0);
  await expect(slider).toHaveAttribute("aria-valuetext", "125 Points");
  await expect(summary).toContainText(/\$25\.00\s*USD/);
  await store.getByLabel("Payment currency").selectOption("EUR");
  await expect(slider).toHaveAttribute("aria-valuetext", "125 Points");
  await expect(summary).toContainText(/\u20ac25\.00\s*EUR/);
  await store.getByRole("button", { name: "250 Points", exact: true }).click();
  await expect(slider).toHaveAttribute("aria-valuetext", "250 Points");
  await expect(summary).toContainText(/\u20ac50\.00\s*EUR/);
  await slider.press("Home");
  await expect(slider).toHaveAttribute("aria-valuetext", "25 Points");
  await expect(summary).toContainText(/\u20ac5\.00\s*EUR/);
  await slider.press("ArrowRight");
  await expect(slider).toHaveAttribute("aria-valuetext", "50 Points");
  await expect(summary).toContainText(/\u20ac10\.00\s*EUR/);
  await slider.press("End");
  await expect(slider).toHaveAttribute("aria-valuetext", "2,500 Points");
  await expect(summary).toContainText(/\u20ac500\.00\s*EUR/);
  await expect(page.getByRole("contentinfo").getByText("17610517", { exact: true })).toBeVisible();
  await expect(page.getByRole("contentinfo").getByText("INTERNATIONAL HOUSE", { exact: true })).toBeVisible();
  await expect(page.getByRole("img", { name: /^(Visa|Mastercard)$/ })).toHaveCount(0);
  await expect(page.getByText("Purchases unavailable")).toBeVisible();
  await expect(store.getByText("No recurring charges", { exact: true })).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(slider).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.goto("/");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(395);
  await page.getByLabel("Open navigation").click();
  await expect(page.getByRole("navigation", { name: "Mobile navigation" }).getByRole("link", { name: "Operations" })).toBeVisible();
});

test("interactive tutorial and complete free demo with saved progress", async ({ page }) => {
  await page.goto("/how-to-play");
  await page.getByRole("button", { name: "Next step" }).click();
  await expect(page.getByText("Review the assignment and the characters involved.", { exact: false })).toBeVisible();
  await page.getByLabel("Enter your answer").fill("code");
  await page.getByRole("button", { name: "Submit answer" }).click();
  await expect(page.getByText("Transmission decoded.", { exact: false })).toBeVisible();
  await page.goto("/demo");
  await expect(page.getByRole("heading", { name: "Intercepted Transmission" })).toBeVisible();
  await page.getByLabel("Enter your answer").fill("incorrect");
  await page.getByRole("button", { name: "Submit answer" }).click();
  await expect(page.getByText("That answer doesn’t match", { exact: false })).toBeVisible();
  await page.getByLabel("Enter your answer").fill("lighthouse");
  await page.getByRole("button", { name: "Submit answer" }).click();
  await expect(page.getByRole("heading", { name: "The Field Report" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "The Field Report" })).toBeVisible();
  await page.getByLabel("Enter your answer").fill("north");
  await page.getByRole("button", { name: "Submit answer" }).click();
  await page.getByRole("radio", { name: "North Lighthouse" }).check();
  await page.getByRole("button", { name: "Submit answer" }).click();
  await expect(page.getByRole("heading", { name: "Mission complete" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Create my agent account" })).toBeVisible();
  await page.getByRole("button", { name: "Replay demo" }).click();
  await expect(page.getByRole("heading", { name: "Intercepted Transmission" })).toBeVisible();
});

test("protects dashboard and admin endpoints from unauthenticated users", async ({ page }) => {
  await page.goto("/hq");
  await expect(page).toHaveURL(/\/login\?next=\/hq/);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login\?next=\/admin/);
  const response = await page.request.post("/api/actions/admin-wallet", {
    headers: { Origin: "http://localhost:3100" }, data: {},
  });
  expect(response.status()).toBe(401);
});

test("registers, signs in, and shows an empty Points Account", async ({ page }) => {
  test.skip(!process.env.TEST_MONGODB_URI, "Set TEST_MONGODB_URI to a replica set.");
  const email = "field-agent@agentvault.test";
  const password = "training-password-only";
  await page.goto("/signup");
  await page.getByLabel("Agent codename").fill("Finch");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: false }).fill(password);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create agent account" }).click();
  await expect(page.getByText("your account is ready to sign in", { exact: false })).toBeVisible();
  await login(page, email, password);
  await expect(page.getByRole("heading", { name: "Finch" })).toBeVisible();
  await page.goto("/points");
  await expect(page.getByText("Purchases unavailable", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Pay / })).toHaveCount(0);
  await page.goto("/hq");
  await page.getByRole("link", { name: "Points Account", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Points Account" })).toBeVisible();
  await expect(page.getByText("Available Points")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Pay / })).toHaveCount(0);
  await expect(page.getByText("Purchases unavailable")).toBeVisible();
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/hq$/);
  const forbidden = await page.request.post("/api/actions/admin-settings", {
    headers: { Origin: "http://localhost:3100" }, data: { announcement: "Unexpected edit" },
  });
  expect(forbidden.status()).toBe(403);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/localhost:3100\/$/);
});

test("administrator can inspect missions, edit Points pricing, and save a site announcement", async ({ page }) => {
  test.skip(!process.env.TEST_MONGODB_URI, "Set TEST_MONGODB_URI to a replica set.");
  await login(page, "control@agentvault.test", process.env.PW_AGENTVAULT_ADMIN_PASSWORD!);
  await page.getByRole("link", { name: "Admin", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Admin overview" })).toBeVisible();
  await page.getByRole("navigation", { name: "Admin navigation" }).getByRole("link", { name: "Missions" }).click();
  await page.getByRole("row", { name: /The Missing Agent/ }).getByRole("link", { name: "Edit mission" }).click();
  await expect(page.getByRole("textbox", { name: "Accepted answers, one per line" }).first()).toHaveValue("Berth 14");
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await expect(page.getByRole("region", { name: "Player preview" })).toBeVisible();
  await page.getByRole("link", { name: "Points pricing" }).click();
  await page.getByLabel("Points per USD").fill("6");
  await page.getByRole("button", { name: "Save Points pricing" }).click();
  await expect(page.getByText("Points pricing saved.", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await page.getByLabel("Homepage announcement").fill("Training desk available today.");
  await page.getByRole("button", { name: "Save announcement" }).click();
  await expect(page.getByText("Changes saved.")).toBeVisible();
  await page.goto("/");
  await expect(page.locator(".marquee-group:not([aria-hidden])").getByText("Training desk available today.")).toBeVisible();
  await page.goto("/points");
  const store = page.getByRole("form", { name: "Purchase Points" });
  await expect(store.getByText("150", { exact: true })).toBeVisible();
  await store.getByLabel("Payment currency").selectOption("EUR");
  await expect(store.getByRole("slider", { name: "Points to purchase" })).toHaveAttribute("aria-valuetext", "150 Points");
  await expect(store.getByRole("region", { name: "Purchase summary" })).toContainText(/\u20ac30\.00\s*EUR/);
});

test("unlocks and completes a premium case with an audited Points adjustment", async ({ page, browser }) => {
  test.skip(!process.env.TEST_MONGODB_URI, "Set TEST_MONGODB_URI to a replica set.");
  const email = "premium-agent@agentvault.test";
  const password = "premium-training-password";
  await page.goto("/signup");
  await page.getByLabel("Agent codename").fill("Night Heron");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: false }).fill(password);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create agent account" }).click();
  await expect(page.getByText("your account is ready to sign in", { exact: false })).toBeVisible();

  const control = await browser.newPage({ baseURL: "http://localhost:3100" });
  await login(control, "control@agentvault.test", process.env.PW_AGENTVAULT_ADMIN_PASSWORD!);
  await control.goto("/admin/settings");
  await control.getByRole("link", { name: "Adjust user Points" }).click();
  await control.getByLabel("Search by email or codename").fill("premium-agent");
  await control.getByRole("button", { name: "Search users" }).click();
  await control.getByRole("row", { name: /premium-agent@agentvault/ }).getByRole("link", { name: "Adjust Points" }).click();
  await control.getByLabel("Points change").fill("40");
  await control.getByLabel("Reason").fill("Playwright test Points adjustment.");
  control.once("dialog", dialog => dialog.accept());
  await control.getByRole("button", { name: "Apply adjustment" }).click();
  await expect(control.getByText("Adjustment entered in the ledger.")).toBeVisible();
  await control.close();

  await login(page, email, password);
  await page.goto("/operations/the-missing-agent");
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Unlock for 20 Points" }).click();
  await expect(page).toHaveURL(/\/hq\/operations\/the-missing-agent$/);
  await page.getByRole("radio", { name: "Berth 14" }).check();
  await page.getByRole("button", { name: "Submit answer" }).click();
  await expect(page.getByRole("heading", { name: "Wren’s Marker" })).toBeVisible();
  await page.getByLabel("Field notes").fill("Berth 14 and the anchor marker.");
  await expect(page.getByText("Notes saved.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Field notes")).toHaveValue("Berth 14 and the anchor marker.");
  await page.getByLabel("Enter your answer").fill("anchor");
  await page.getByRole("button", { name: "Submit answer" }).click();
  await page.getByRole("radio", { name: "Is the anchor still down?" }).check();
  await page.getByRole("button", { name: "Submit answer" }).click();
  await page.getByLabel("Enter the sequence").fill("Lock, Signal, Transfer");
  await page.getByRole("button", { name: "Submit answer" }).click();
  await page.getByRole("radio", { name: "Anchor Room" }).check();
  await page.getByRole("button", { name: "Submit answer" }).click();
  await expect(page.getByRole("heading", { name: "Mission complete" })).toBeVisible();
  await expect(page.getByText("+200 XP.", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Replay operation" }).click();
  await expect(page.getByRole("heading", { name: "Manifest anomaly" })).toBeVisible();
  await expect(page.getByText("OPERATION REPLAY", { exact: true })).toBeVisible();
  await page.goto("/hq/achievements");
  await expect(page.getByText("Field Tracker", { exact: true })).toBeVisible();
  await page.goto("/hq/wallet/history?page=1");
  await expect(page).toHaveURL(/\/hq\/points\/history\?page=1$/);
  await expect(page.getByRole("row", { name: /MISSION The Missing Agent -20 20/ })).toBeVisible();
});

test("admin can publish a new case and saves an authenticated tour preference", async ({ page, browser }) => {
  test.skip(!process.env.TEST_MONGODB_URI, "Set TEST_MONGODB_URI to a replica set.");
  const email = "control@agentvault.test";
  const password = process.env.PW_AGENTVAULT_ADMIN_PASSWORD!;
  await login(page, email, password);
  await page.goto("/admin/operations/new");
  await page.getByLabel("Title", { exact: true }).fill("Archive Echo");
  await page.getByLabel("URL slug").fill("archive-echo");
  await page.getByLabel("Catalog description").fill("A short training case from the annex.");
  await page.getByLabel("Mission briefing").fill("Control needs the missing letter in the archive label.");
  await page.getByLabel("Characters, one per line").fill("Control, training supervisor");
  await page.getByLabel("Achievement badge").fill("Echo Reader");
  await page.getByLabel("Publication status").selectOption("published");
  await page.getByLabel("Stage title").fill("Read the label");
  await page.getByLabel("Prompt", { exact: true }).fill("What comes after A?");
  await page.getByLabel("Accepted answers, one per line").fill("B");
  await page.getByRole("button", { name: "Save mission" }).click();
  await expect(page).toHaveURL(/\/admin\/operations\/[a-f0-9]{24}\/edit$/);
  await page.goto("/operations/archive-echo");
  await expect(page.getByRole("heading", { name: "Archive Echo" })).toBeVisible();
  await page.goto("/");
  const preference = page.waitForResponse(response => response.url().endsWith("/api/actions/tour-preference"));
  await page.getByRole("button", { name: "Skip for now" }).click();
  expect((await preference).ok()).toBe(true);
  await expect(page.getByRole("complementary", { name: "New recruit detected" })).toHaveCount(0);
  const fresh = await browser.newPage({ baseURL: "http://localhost:3100" });
  try {
    await login(fresh, email, password);
    await fresh.goto("/");
    await expect(fresh.getByRole("link", { name: "Start free operation" })).toBeVisible();
    await expect.poll(() => fresh.getByRole("button", { name: "Skip for now" }).count(), { timeout: 2000 }).toBe(0);
  } finally { await fresh.close(); }
});

