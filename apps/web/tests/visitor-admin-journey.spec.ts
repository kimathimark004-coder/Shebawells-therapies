import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import path from "node:path";

test("visitor requests an appointment and an admin confirms it without publishing drafts", async ({ page, request }) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const serviceResponse = await request.get("http://localhost:4000/api/services");
  expect(serviceResponse.ok()).toBeTruthy();
  const services = await serviceResponse.json() as Array<{ id: string; name: string }>;
  expect(services.length).toBeGreaterThan(0);

  if (process.env.SAVE_PORTFOLIO_SCREENSHOTS === "true") {
    const screenshots = path.resolve(process.cwd(), "../../docs/screenshots");
    await mkdir(screenshots, { recursive: true });
    await page.goto("/");
    await page.screenshot({ path: path.join(screenshots, "home-desktop.png"), fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: path.join(screenshots, "home-mobile.png"), fullPage: true });
    await page.setViewportSize({ width: 1280, height: 900 });
  }

  const unauthenticated = await request.get("http://localhost:4000/api/admin/overview");
  expect(unauthenticated.status()).toBe(401);

  const validationHeaders = { Origin: "http://localhost:3000", "X-Requested-With": "fetch" };
  const missingBookingConsent = await request.post("http://localhost:4000/api/bookings", {
    headers: validationHeaders,
    data: {
      serviceId: services[0].id,
      startsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      clientName: "Consent Test",
      clientEmail: "consent-test@example.test",
    },
  });
  expect(missingBookingConsent.status()).toBe(400);
  const missingContactConsent = await request.post("http://localhost:4000/api/contact", {
    headers: validationHeaders,
    data: { name: "Consent Test", email: "consent-test@example.test", message: "This enquiry has no consent flag." },
  });
  expect(missingContactConsent.status()).toBe(400);

  await page.goto("/contact");
  await expect(page.getByRole("checkbox")).toHaveAttribute("required", "");
  await expect(page.getByRole("link", { name: "privacy notice (draft)" })).toHaveAttribute("href", "/privacy");
  let date: string | undefined;
  for (let offset = 8; offset < 60 && !date; offset += 1) {
    const candidate = new Date();
    candidate.setUTCDate(candidate.getUTCDate() + offset);
    if (candidate.getUTCDay() === 0 || candidate.getUTCDay() === 6) continue;
    const candidateDate = candidate.toISOString().slice(0, 10);
    const availability = await request.get(`http://localhost:4000/api/availability?serviceId=${services[0].id}&date=${candidateDate}`);
    if (!availability.ok()) throw new Error(`Could not load availability for ${candidateDate}: ${availability.status()}`);
    const result = await availability.json() as { slots: Array<{ startsAt: string }> };
    if (result.slots.length > 0) date = candidateDate;
  }
  if (!date) throw new Error("No seeded appointment availability found within the booking horizon.");
  const email = `e2e-${Date.now()}@example.test`;

  await page.goto("/booking");
  await page.getByLabel("Service").selectOption(services[0].id);
  await page.getByLabel("Preferred date").fill(date);
  await page.getByRole("button", { name: /See available times/ }).click();
  const firstSlot = page.locator(".slot-option").first();
  await expect(firstSlot).toBeVisible();
  const requestedTime = await firstSlot.textContent();
  await firstSlot.click();
  await page.getByRole("button", { name: /Continue/ }).click();
  await expect(page.getByRole("checkbox")).toHaveAttribute("required", "");
  await page.getByLabel("Your name").fill("Consent Test Visitor");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("I have read the privacy notice. I understand this is a request, not a confirmed appointment.").check();
  await page.getByRole("button", { name: /Review request/ }).click();
  await expect(page.getByRole("heading", { name: "Review your request." })).toBeVisible();
  await expect(page.getByText(email)).toBeVisible();
  const bookingResponse = page.waitForResponse((response) => response.url().endsWith("/api/bookings") && response.request().method() === "POST");
  await page.getByRole("button", { name: /Request appointment/ }).click();
  const submitted = await bookingResponse;
  expect(submitted.ok()).toBeTruthy();
  const bookingResult = await submitted.json() as { reference: string; status: string };
  expect(bookingResult.status).toBe("PENDING");
  expect(bookingResult).not.toHaveProperty("clientEmail");
  expect(bookingResult).not.toHaveProperty("adminNotes");
  await expect(page.getByRole("heading", { name: "Your request has been received." })).toBeVisible();
  await expect(page.getByText(/SW-[A-F0-9]{16}/)).toBeVisible();

  const availability = await request.get(`http://localhost:4000/api/availability?serviceId=${services[0].id}&date=${date}`);
  const { slots } = await availability.json() as { slots: Array<{ localTime: string }> };
  expect(slots.some((slot) => slot.localTime === requestedTime)).toBeFalsy();

  await page.goto("/admin");
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
    throw new Error("Provide private admin setup values to run the admin E2E journey.");
  }
  await page.getByLabel("Email address").fill(process.env.ADMIN_EMAIL);
  await page.getByLabel("Password").fill(process.env.ADMIN_PASSWORD);
  const loginResponse = page.waitForResponse(
    (response) => response.url().endsWith("/api/auth/login") && response.request().method() === "POST",
  );
  await page.getByRole("button", { name: /Sign in securely/ }).click();
  expect((await loginResponse).status()).toBe(201);
  await expect(page.getByRole("heading", { name: "Good to see you." })).toBeVisible();
  await page.goto("/admin/bookings");
  const appointmentSort = page.getByLabel("Sort appointments");
  await appointmentSort.selectOption("asc");
  await expect(appointmentSort).toHaveValue("asc");
  await appointmentSort.selectOption("desc");
  await page.getByRole("button", { name: "Agenda view" }).click();
  await expect(page.getByRole("region", { name: "Appointment agenda" })).toBeVisible();
  await page.getByRole("button", { name: "Table view" }).click();
  const clientRow = page.getByRole("row").filter({ hasText: email });
  const clientLink = clientRow.getByRole("link", { name: "Consent Test Visitor" });
  await expect(clientLink).toBeVisible();
  await clientLink.click();
  await expect(page.getByText(email)).toBeVisible();
  await page.getByLabel("Visible to administrators only").fill("E2E private admin note");
  await page.getByRole("button", { name: "Save private notes" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Private notes saved." })).toBeVisible();
  await page.getByRole("button", { name: "Confirm request" }).click();
  await expect(page.getByText("CONFIRMED", { exact: true })).toBeVisible();

  await page.goto("/admin/journal");
  const articleTitle = `Review-only article ${Date.now()}`;
  await page.getByLabel("Title", { exact: true }).fill(articleTitle);
  await page.getByLabel("Stable URL slug").fill(articleTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, ""));
  await page.getByLabel("Excerpt").fill("A private draft summary for the automated content review.");
  await page.getByLabel(/Article body/).fill("A plain-text paragraph kept in the administrator review area.");
  await page.getByRole("button", { name: "Preview article" }).click();
  await expect(page.locator(".journal-preview")).toContainText("A plain-text paragraph kept in the administrator review area.");
  await page.getByLabel("Publishing status").selectOption("DRAFT");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Draft saved." })).toBeVisible();
  const journalResponse = await request.get("http://localhost:4000/api/journal");
  expect(journalResponse.ok()).toBeTruthy();
  expect(await journalResponse.json()).toMatchObject({ items: [], total: 0 });
  const journalPage = await page.goto("/journal");
  expect(journalPage?.status()).toBe(404);
  await expect(page.locator("body")).not.toContainText(articleTitle);
  await page.goto("/admin/journal");
  const articleRow = page.getByRole("row").filter({ hasText: articleTitle });
  page.once("dialog", (dialog) => dialog.accept());
  await articleRow.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Article deleted." })).toBeVisible();

  await page.goto("/admin/settings");
  const minimumNotice = page.getByLabel("Minimum notice (hours)");
  const bookingWindow = page.getByLabel("Booking window (days)");
  const bookingTimezone = page.getByLabel("Practice timezone");
  await expect(bookingTimezone).toHaveValue("Africa/Nairobi");
  const originalSettings = {
    minimumNotice: await minimumNotice.inputValue(),
    bookingWindow: await bookingWindow.inputValue(),
  };
  let temporarySettingsApplied = false;
  try {
    await minimumNotice.fill("48");
    await bookingWindow.fill("30");
    await expect(minimumNotice).toHaveValue("48");
    await expect(bookingWindow).toHaveValue("30");
    const settingsResponse = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/admin/settings") &&
        response.request().method() === "PUT",
    );
    await page.getByRole("button", { name: "Save settings" }).click();
    temporarySettingsApplied = true;
    expect(await (await settingsResponse).json()).toMatchObject({
      minimumNoticeHours: 48,
      bookingWindowDays: 30,
    });
    await expect(page.getByRole("status").filter({ hasText: "Booking settings saved." })).toBeVisible();
    await expect(minimumNotice).toHaveValue("48");
    await expect(bookingWindow).toHaveValue("30");
    const publicSettings = await request.get("http://localhost:4000/api/public/settings");
    expect(await publicSettings.json()).toMatchObject({
      displayName: "Shebawells Therapies",
      publicEmail: "therapiessheba@gmail.com",
      bookingTimezone: "Africa/Nairobi",
    });
  } finally {
    if (temporarySettingsApplied) {
      await page.goto("/admin/settings");
      await expect(minimumNotice).toHaveValue("48");
      await expect(bookingWindow).toHaveValue("30");
      await minimumNotice.fill(originalSettings.minimumNotice);
      await bookingWindow.fill(originalSettings.bookingWindow);
      await page.getByRole("button", { name: "Save settings" }).click();
      await expect(page.getByRole("status").filter({ hasText: "Booking settings saved." })).toBeVisible();
      await expect(minimumNotice).toHaveValue(originalSettings.minimumNotice);
    }
  }
});
