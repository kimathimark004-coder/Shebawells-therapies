import { expect, test } from "@playwright/test";

const API_URL = process.env.API_URL_INTERNAL || "http://127.0.0.1:4000";
const ORIGIN = process.env.WEB_ORIGIN || "http://localhost:3000";

test("visitor requests an appointment and an admin confirms it without publishing drafts", async ({ page, request }) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: "reduce" });

  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
    throw new Error("Provide private admin setup values to run the admin E2E journey.");
  }

  const serviceResponse = await request.get(`${API_URL}/api/services`);
  expect(serviceResponse.ok()).toBeTruthy();
  const services = (await serviceResponse.json()) as Array<{ id: string; name: string }>;
  expect(services.length).toBeGreaterThan(0);

  const unauthenticated = await request.get(`${API_URL}/api/admin/overview`);
  expect(unauthenticated.status()).toBe(401);

  const validationHeaders = { Origin: ORIGIN, "X-Requested-With": "fetch" };
  const missingContactConsent = await request.post(`${API_URL}/api/contact`, {
    headers: validationHeaders,
    data: { name: "Consent Test", email: "consent-test@example.test", message: "This enquiry has no consent flag." },
  });
  expect(missingContactConsent.status()).toBe(400);

  await page.goto("/contact");
  const contactForm = page.locator("form").filter({ has: page.getByRole("checkbox", { name: /privacy notice/i }) });
  await expect(contactForm.getByRole("checkbox")).toHaveAttribute("required", "");
  await expect(contactForm.getByRole("link", { name: "privacy notice", exact: true })).toHaveAttribute("href", "/privacy");

  const loginRes = await request.post(`${API_URL}/api/auth/login`, {
    headers: validationHeaders,
    data: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD },
  });
  expect(loginRes.status()).toBe(201);

  const originalSettings = (await (await request.get(`${API_URL}/api/admin/settings`)).json()) as Record<string, unknown>;
  const originalRules = (await (await request.get(`${API_URL}/api/admin/availability/rules`)).json()) as Array<{
    weekday: number;
    startTime: string;
    endTime: string;
    active: boolean;
  }>;

  try {
    // Booking API must block submissions (503) while Privacy or Terms remain unapproved.
    if (!originalSettings.privacyApproved || !originalSettings.termsApproved) {
      const blocked = await request.post(`${API_URL}/api/bookings`, {
        headers: validationHeaders,
        data: {
          serviceId: services[0].id,
          startsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
          clientName: "Gate Test",
          clientEmail: "gate-test@example.test",
          privacyAccepted: true,
        },
      });
      expect(blocked.status()).toBe(503);
    }

    // Temporarily approve test legal policies and Mon-Fri hours inside this test run only.
    const approveRes = await request.put(`${API_URL}/api/admin/settings`, {
      headers: validationHeaders,
      data: {
        minimumNoticeHours: originalSettings.minimumNoticeHours,
        bookingWindowDays: originalSettings.bookingWindowDays,
        privacyLawfulBasis: "Consent for E2E verification only.",
        privacyProviders: "Local CI PostgreSQL test runner.",
        privacyRetention: "Deleted after CI test completion.",
        privacyOdpcStatus: "CI test fixture status.",
        privacyApproved: true,
        termsPaymentTerms: "CI test payment timing fixture.",
        termsCancellationRules: "CI test cancellation fixture.",
        termsDisputeWording: "CI test dispute resolution fixture.",
        termsApproved: true,
      },
    });
    expect(approveRes.ok()).toBeTruthy();

    const rulesRes = await request.put(`${API_URL}/api/admin/availability/rules`, {
      headers: validationHeaders,
      data: {
        rules: [1, 2, 3, 4, 5].map((weekday) => ({
          weekday,
          startTime: "09:00",
          endTime: "17:00",
          active: true,
        })),
      },
    });
    expect(rulesRes.ok()).toBeTruthy();

    const missingBookingConsent = await request.post(`${API_URL}/api/bookings`, {
      headers: validationHeaders,
      data: {
        serviceId: services[0].id,
        startsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
        clientName: "Consent Test",
        clientEmail: "consent-test@example.test",
      },
    });
    expect(missingBookingConsent.status()).toBe(400);

    let date: string | undefined;
    for (let offset = 8; offset < 60 && !date; offset += 1) {
      const candidate = new Date();
      candidate.setUTCDate(candidate.getUTCDate() + offset);
      if (candidate.getUTCDay() === 0 || candidate.getUTCDay() === 6) continue;
      const candidateDate = candidate.toISOString().slice(0, 10);
      const availability = await request.get(`${API_URL}/api/availability?serviceId=${services[0].id}&date=${candidateDate}`);
      if (!availability.ok()) throw new Error(`Could not load availability for ${candidateDate}: ${availability.status()}`);
      const result = (await availability.json()) as { slots: Array<{ startsAt: string }> };
      if (result.slots.length > 0) date = candidateDate;
    }
    if (!date) throw new Error("No appointment availability found within the booking horizon.");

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
    await page.getByLabel(/privacy notice and terms of use/i).check();
    await page.getByRole("button", { name: /Review request/ }).click();
    await expect(page.getByRole("heading", { name: "Review your request." })).toBeVisible();
    await expect(page.getByText(email)).toBeVisible();
    const bookingResponse = page.waitForResponse(
      (response) => response.url().endsWith("/api/bookings") && response.request().method() === "POST",
    );
    await page.getByRole("button", { name: /Request appointment/ }).click();
    const submitted = await bookingResponse;
    expect(submitted.ok()).toBeTruthy();
    const bookingResult = (await submitted.json()) as { reference: string; status: string };
    expect(bookingResult.status).toBe("PENDING");
    expect(bookingResult).not.toHaveProperty("clientEmail");
    expect(bookingResult).not.toHaveProperty("adminNotes");
    await expect(page.getByRole("heading", { name: /received your request/i })).toBeVisible();
    await expect(page.getByText(/SW-[A-F0-9]{16}/)).toBeVisible();

    const availability = await request.get(`${API_URL}/api/availability?serviceId=${services[0].id}&date=${date}`);
    const { slots } = (await availability.json()) as { slots: Array<{ localTime: string }> };
    expect(slots.some((slot) => slot.localTime === requestedTime)).toBeFalsy();

    await page.goto("/admin");
    await page.getByLabel("Email address").fill(process.env.ADMIN_EMAIL);
    await page.getByLabel("Password").fill(process.env.ADMIN_PASSWORD);
    const uiLogin = page.waitForResponse(
      (response) => response.url().endsWith("/api/auth/login") && response.request().method() === "POST",
    );
    await page.getByRole("button", { name: /Sign in securely/ }).click();
    expect((await uiLogin).status()).toBe(201);
    await expect(page.getByRole("heading", { name: "Good to see you." })).toBeVisible();

    await page.goto("/admin/bookings");
    const appointmentSort = page.getByLabel("Sort appointments");
    await appointmentSort.selectOption("asc");
    await expect(appointmentSort).toHaveValue("asc");
    await appointmentSort.selectOption("desc");
    await page.getByRole("button", { name: "Agenda", exact: true }).click();
    await expect(page.locator("section.agenda-day").first()).toBeVisible();
    await page.getByRole("button", { name: "Table", exact: true }).click();
    const clientRow = page.getByRole("row").filter({ hasText: bookingResult.reference });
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
    await page.getByLabel("URL slug").fill(articleTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, ""));
    await page.getByLabel("Excerpt").fill("A private draft summary for the automated content review.");
    await page.getByLabel(/Article body/).fill("A plain-text paragraph kept in the administrator review area.");
    await page.getByRole("button", { name: "Preview article" }).click();
    await expect(page.locator(".journal-preview")).toContainText("A plain-text paragraph kept in the administrator review area.");
    await page.getByLabel("Publishing status").selectOption("DRAFT");
    await page.getByRole("button", { name: "Save draft" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Draft saved." })).toBeVisible();

    const journalResponse = await request.get(`${API_URL}/api/journal`);
    expect(journalResponse.ok()).toBeTruthy();
    expect(await journalResponse.json()).toMatchObject({ items: [], total: 0 });
    const journalPage = await page.goto("/journal");
    expect(journalPage?.status()).toBe(200);
    await expect(page.locator("body")).not.toContainText(articleTitle);

    await page.goto("/admin/journal");
    const articleRow = page.getByRole("row").filter({ hasText: articleTitle });
    await articleRow.getByRole("button", { name: "Delete", exact: true }).click();
    await articleRow.getByRole("button", { name: "Yes, delete", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Article deleted." })).toBeVisible();
    await expect(articleRow).toHaveCount(0);

    await page.goto("/admin/settings");
    const minimumNotice = page.getByLabel("Minimum notice (hours)");
    const bookingWindow = page.getByLabel("Booking window (days)");
    const bookingTimezone = page.getByLabel("Practice timezone");
    await expect(bookingTimezone).toHaveValue("Africa/Nairobi");
    await minimumNotice.fill("48");
    await bookingWindow.fill("30");
    const settingsResponse = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/admin/settings") &&
        response.request().method() === "PUT",
    );
    await page.getByRole("button", { name: "Save settings" }).click();
    expect(await (await settingsResponse).json()).toMatchObject({
      minimumNoticeHours: 48,
      bookingWindowDays: 30,
    });
    await expect(page.getByRole("status").filter({ hasText: "Practice settings saved." })).toBeVisible();

    const publicSettings = await request.get(`${API_URL}/api/public/settings`);
    expect(await publicSettings.json()).toMatchObject({
      displayName: "Shebawells Therapies",
      publicEmail: "therapiessheba@gmail.com",
      bookingTimezone: "Africa/Nairobi",
    });
  } finally {
    await request.put(`${API_URL}/api/admin/availability/rules`, {
      headers: validationHeaders,
      data: {
        rules: originalRules.map(({ weekday, startTime, endTime, active }) => ({
          weekday,
          startTime,
          endTime,
          active,
        })),
      },
    });
    await request.put(`${API_URL}/api/admin/settings`, {
      headers: validationHeaders,
      data: {
        minimumNoticeHours: originalSettings.minimumNoticeHours,
        bookingWindowDays: originalSettings.bookingWindowDays,
        privacyLawfulBasis: originalSettings.privacyLawfulBasis ?? "",
        privacyProviders: originalSettings.privacyProviders ?? "",
        privacyRetention: originalSettings.privacyRetention ?? "",
        privacyOdpcStatus: originalSettings.privacyOdpcStatus ?? "",
        privacyApproved: Boolean(originalSettings.privacyApproved),
        termsPaymentTerms: originalSettings.termsPaymentTerms ?? "",
        termsCancellationRules: originalSettings.termsCancellationRules ?? "",
        termsDisputeWording: originalSettings.termsDisputeWording ?? "",
        termsApproved: Boolean(originalSettings.termsApproved),
      },
    });
  }
});