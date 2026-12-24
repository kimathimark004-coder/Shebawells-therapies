import { expect, test } from "@playwright/test";

test("production enforces approved content, legal gates, icons, SEO, and auth", async ({
  page,
  request,
}) => {
  test.skip(process.env.DEPLOYMENT_ENV !== "production");

  // Core public routes must all return HTTP 200 (never 404 for draft legal pages).
  for (const route of [
    "/",
    "/about",
    "/services",
    "/booking",
    "/contact",
    "/journal",
    "/privacy",
    "/terms",
  ]) {
    const response = await page.goto(route);
    expect(response?.status(), `${route} should render HTTP 200`).toBe(200);
    const body = await page.locator("body").innerText();
    expect(body, `${route} must not use two-word brand name`).not.toContain("Sheba Wells");
    expect(body, `${route} must not expose internal placeholder text`).not.toMatch(
      /\[\s*TO BE CONFIRMED/i,
    );
    expect(body, `${route} must not expose obsolete registration number`).not.toContain(
      "C&P/P/3207/2025",
    );
    expect(body, `${route} must not expose dummy M-Pesa number`).not.toContain("0720 312451");
    expect(body, `${route} must not expose developer wording`).not.toContain("practice server");
  }

  // Home page carries exact full brand name and verified emergency lines.
  await page.goto("/");
  await expect(page).toHaveTitle("Shebawells Therapies | Counselling & Therapy in Nairobi");
  const homeBody = await page.locator("body").innerText();
  expect(homeBody).toContain("Shebawells Therapies");
  expect(homeBody).toContain("1199");
  expect(homeBody).toContain("999");

  // Services page keeps approved fees and hides unconfirmed payment details.
  await page.goto("/services");
  await expect(page).toHaveTitle("Sessions & Fees | Shebawells Therapies");
  const servicesBody = await page.locator("body").innerText();
  expect(servicesBody).toContain("Individual Therapy");
  expect(servicesBody).toContain("Couples Counselling");
  expect(servicesBody).toContain("Group Sessions");

  // Legal pages & booking gate must reflect current approval state honestly.
  const settingsRes = await request.get("http://127.0.0.1:4000/api/public/settings");
  expect(settingsRes.ok()).toBeTruthy();
  const settings = (await settingsRes.json()) as {
    privacyApproved: boolean;
    termsApproved: boolean;
    bookingLegalReady: boolean;
    paymentConfirmed: boolean;
    mpesaNumber: string;
  };
  if (!settings.paymentConfirmed) {
    expect(settings.mpesaNumber).toBe("");
  }

  if (!settings.privacyApproved) {
    await page.goto("/privacy");
    await expect(page.locator("body")).toContainText("Being finalised");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  }
  if (!settings.termsApproved) {
    await page.goto("/terms");
    await expect(page.locator("body")).toContainText("Being finalised");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  }

  if (!settings.bookingLegalReady) {
    await page.goto("/booking");
    await expect(page.locator("body")).toContainText("Online booking is paused");
    const blockedRes = await request.post("http://127.0.0.1:4000/api/bookings", {
      headers: {
        Origin: process.env.WEB_ORIGIN || "http://localhost:3000",
        "X-Requested-With": "fetch",
        "Content-Type": "application/json",
      },
      data: {
        serviceId: "nonexistent-service",
        startsAt: "2030-01-15T10:00:00.000Z",
        clientName: "Test Visitor",
        clientEmail: "visitor@example.test",
        privacyAccepted: true,
      },
    });
    expect(blockedRes.status(), "API must block booking while policies are unapproved").toBe(503);
  }

  // Contact page always has valid working legal link and enquiry consent checkbox.
  await page.goto("/contact");
  await expect(page.getByRole("link", { name: /privacy notice/i }).first()).toHaveAttribute(
    "href",
    "/privacy",
  );
  await expect(page.getByRole("checkbox").first()).toBeVisible();

  // Admin API rejects unauthenticated visitors.
  const adminRes = await request.get("http://127.0.0.1:4000/api/admin/bookings");
  expect(adminRes.status()).toBe(401);

  // Robots disallows private/admin/confirmation/review routes.
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("/admin");
  expect(robots).toContain("/booking/confirmation");
  expect(robots).toContain("/review");

  // Favicons and webmanifest return HTTP 200.
  for (const asset of ["/favicon.ico", "/icon.svg", "/apple-icon.png", "/site.webmanifest"]) {
    const res = await request.get(asset);
    expect(res.status(), `${asset} should return 200`).toBe(200);
  }
});
