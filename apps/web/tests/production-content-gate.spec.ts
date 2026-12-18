import { expect, test } from "@playwright/test";

test("production hides unapproved services, journal, legal copy and enquiry form", async ({
  page,
  request,
}) => {
  test.skip(process.env.DEPLOYMENT_ENV !== "production");

  const services = await request.get("http://localhost:4000/api/services");
  expect(await services.json()).toEqual([]);
  const journal = await request.get("http://localhost:4000/api/journal");
  expect(await journal.json()).toMatchObject({ items: [], total: 0 });

  for (const route of ["/services", "/booking", "/journal", "/privacy", "/terms"]) {
    const response = await page.goto(route);
    expect(response?.status(), `${route} should remain unpublished`).toBe(404);
  }

  await page.goto("/");
  await expect(page.getByText("Draft: pending approval")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Journal" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Sessions" })).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText("1199");
  await expect(page.locator('img[src*="therapy-room"], img[src*="dorcasmarangu"]')).toHaveCount(0);

  await page.goto("/about");
  await expect(page.getByText("Draft: pending approval")).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText("I work in an integrative way");
  await expect(page.locator('img[src*="therapy-room"], img[src*="dorcasmarangu"]')).toHaveCount(0);
  await expect(page.locator("body")).toContainText(
    "Registered with the Counsellors and Psychologists Board. Reg. No. C&P/P/3207/2025. Authorised from 31 January 2025.",
  );

  await page.goto("/contact");
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Privacy notice" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Terms" })).toHaveCount(0);
  await expect(page.locator("body")).toContainText(
    "Registered with the Counsellors and Psychologists Board. Reg. No. C&P/P/3207/2025. Authorised from 31 January 2025.",
  );
});
