import { expect, test } from "@playwright/test";

function contrastRatio(foreground: string, background: string) {
  const luminance = (color: string) => {
    const hex = color.match(/^#([0-9a-f]{6})$/i)?.[1];
    const channels = hex
      ? [0, 2, 4].map((index) => Number.parseInt(hex.slice(index, index + 2), 16))
      : color.match(/\d+/g)?.slice(0, 3).map(Number);
    if (!channels || channels.length !== 3) throw new Error(`Unexpected color: ${color}`);
    const [red, green, blue] = channels.map((channel) => {
      const value = channel / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

test("public controls support keyboard focus, readable contrast and labelled forms", async ({ page }) => {
  test.skip(process.env.DEPLOYMENT_ENV !== "staging");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/services");

  const serviceCard = page.locator(".service-card").first();
  await expect(serviceCard).toBeVisible();
  const reducedMotion = await serviceCard.evaluate((element) => {
    const style = getComputedStyle(element);
    return { animationName: style.animationName, duration: style.animationDuration };
  });
  expect(reducedMotion.animationName).toBe("none");
  expect(Number.parseFloat(reducedMotion.duration)).toBeLessThanOrEqual(0.001);

  await page.emulateMedia({ reducedMotion: "no-preference" });
  const standardMotion = await serviceCard.evaluate((element) => {
    const style = getComputedStyle(element);
    return { animationName: style.animationName, duration: style.animationDuration };
  });
  expect(standardMotion.animationName).toBe("calm-enter");
  expect(Number.parseFloat(standardMotion.duration)).toBeGreaterThan(0.15);
  await page.emulateMedia({ reducedMotion: "reduce" });

  await page.goto("/");
  await page.keyboard.press("Tab");
  const skipLink = page.getByRole("link", { name: "Skip to content" });
  await expect(skipLink).toBeFocused();
  const focusStyles = await skipLink.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      width: style.outlineWidth,
      color: style.outlineColor,
      text: style.color,
      background: style.backgroundColor,
    };
  });
  expect(Number.parseFloat(focusStyles.width)).toBeGreaterThanOrEqual(3);
  expect(contrastRatio(focusStyles.text, focusStyles.background)).toBeGreaterThanOrEqual(4.5);

  for (const image of await page.locator("img, .safe-image-fallback").all()) {
    await image.scrollIntoViewIfNeeded();
    const { src, naturalWidth, objectFit, ratioDiff } = await image.evaluate(async (element) => {
      if (!(element instanceof HTMLImageElement)) {
        throw new Error(`Home page image replaced by fallback: ${element.getAttribute("aria-label")}`);
      }
      const img = element;
      await img.decode();
      const rect = img.getBoundingClientRect();
      return {
        src: img.currentSrc,
        naturalWidth: img.naturalWidth,
        objectFit: getComputedStyle(img).objectFit,
        ratioDiff: Math.abs(img.naturalWidth / img.naturalHeight - rect.width / rect.height),
      };
    });
    expect(naturalWidth, `${src} failed to load`).toBeGreaterThan(0);
    // The element's box can differ from the image ratio when CSS preserves the content ratio.
    if (objectFit === "fill") {
      expect(ratioDiff, `${src} aspect ratio stretched`).toBeLessThan(0.08);
    }
  }

  for (const theme of ["light", "dark"]) {
    if (theme === "dark") {
      await page.goto("/");
      await page.getByRole("button", { name: "Switch to dark mode" }).click();
      await expect(page.getByRole("button", { name: "Switch to light mode" })).toBeVisible();
    }
    await page.goto("/services");
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    const colors = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      const card = document.querySelector(".service-card");
      const detail = document.querySelector(".service-rows dd");
      if (!card || !detail) throw new Error("Staging service content is unavailable.");
      return {
        theme: document.documentElement.dataset.theme,
        ink: getComputedStyle(document.body).color,
        surface: getComputedStyle(document.body).backgroundColor,
        inkSoft: style.getPropertyValue("--ink-soft").trim(),
        eyebrow: getComputedStyle(document.querySelector(".eyebrow")!).color,
        cardText: getComputedStyle(detail).color,
        cardSurface: getComputedStyle(card).backgroundColor,
        controlBorder: style.getPropertyValue("--control-border").trim(),
        focusRing: style.getPropertyValue("--focus-ring").trim(),
      };
    });
    expect(colors.theme).toBe(theme);
    expect(contrastRatio(colors.ink, colors.surface), `${theme} body text`).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(colors.eyebrow, colors.surface), `${theme} eyebrow`).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(colors.cardText, colors.cardSurface),
      `${theme} service text ${colors.cardText} on ${colors.cardSurface} (ink-soft ${colors.inkSoft})`,
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(colors.controlBorder, theme === "dark" ? "rgb(30, 40, 34)" : "rgb(255, 254, 251)"),
      `${theme} control border`,
    ).toBeGreaterThanOrEqual(3);
    expect(
      contrastRatio(colors.focusRing, colors.surface),
      `${theme} focus ring ${colors.focusRing} on ${colors.surface}`,
    ).toBeGreaterThanOrEqual(3);

    await page.goto("/contact");
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    const fieldColors = await page.locator('input[name="name"]').evaluate((element) => {
      const style = getComputedStyle(element);
      return { text: style.color, background: style.backgroundColor, border: style.borderTopColor };
    });
    expect(contrastRatio(fieldColors.text, fieldColors.background), `${theme} form input text`).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(fieldColors.border, fieldColors.background), `${theme} form input border`).toBeGreaterThanOrEqual(3);
  }

  await page.goto("/admin");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const adminInputColors = await page.locator('.login-panel input[name="email"]').evaluate((element) => {
    const style = getComputedStyle(element);
    return { text: style.color, background: style.backgroundColor, border: style.borderTopColor };
  });
  expect(contrastRatio(adminInputColors.text, adminInputColors.background), "dark admin input text").toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(adminInputColors.border, adminInputColors.background), "dark admin input border").toBeGreaterThanOrEqual(3);
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    await page.getByLabel("Email address").fill(process.env.ADMIN_EMAIL);
    await page.getByLabel("Password").fill(process.env.ADMIN_PASSWORD);
    await page.getByRole("button", { name: /Sign in securely/ }).click();
    await expect(page.getByRole("heading", { name: "Good to see you." })).toBeVisible();
    const adminNavigationColors = await page.locator('.admin-menu a[href="/admin/bookings"]').evaluate((element) => {
      const style = getComputedStyle(element);
      return { text: style.color, background: getComputedStyle(element.closest(".admin-wrap")!).backgroundColor };
    });
    expect(contrastRatio(adminNavigationColors.text, adminNavigationColors.background), "dark administrator navigation").toBeGreaterThanOrEqual(4.5);
  }

  for (const route of ["/contact", "/booking"]) {
    await page.goto(route);
    const unlabeled = await page.locator("input:not([type=hidden]), textarea, select").evaluateAll((fields) =>
      fields
        .filter((field) => {
          const control = field as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
          return !control.labels?.length && !control.getAttribute("aria-label") && !control.getAttribute("aria-labelledby");
        })
        .map((field) => field.outerHTML),
    );
    expect(unlabeled, `${route} has fields without accessible labels`).toEqual([]);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe("auto");
    if (route === "/contact") {
      expect(Number.parseFloat(await page.locator("#contact-privacy").evaluate((element) => getComputedStyle(element).fontSize))).toBeGreaterThanOrEqual(16);
    }
    const smallControls = await page.locator("input:not([type=hidden]), textarea, select").evaluateAll((fields) =>
      fields.filter((field) => Number.parseFloat(getComputedStyle(field).fontSize) < 16).map((field) => field.outerHTML),
    );
    expect(smallControls, `${route} has form controls below 16px`).toEqual([]);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const mobileLayout = await page.evaluate(() => ({
    pageWidth: document.documentElement.scrollWidth,
    viewportWidth: document.documentElement.clientWidth,
    themeToggle: document.querySelector(".mobile-controls .theme-toggle")?.getBoundingClientRect().width || 0,
    menuToggle: document.querySelector(".menu-toggle")?.getBoundingClientRect().width || 0,
  }));
  expect(mobileLayout.pageWidth).toBeLessThanOrEqual(mobileLayout.viewportWidth);
  expect(mobileLayout.themeToggle).toBeGreaterThanOrEqual(44);
  expect(mobileLayout.menuToggle).toBeGreaterThanOrEqual(44);

  const menuToggle = page.getByRole("button", { name: "Open menu" });
  await menuToggle.click();
  await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeHidden();
  await expect(menuToggle).toBeFocused();

  for (const route of ["/about", "/services", "/contact", "/booking"]) {
    await page.goto(route);
    const overflow = await page.evaluate(() => ({
      pageWidth: document.documentElement.scrollWidth,
      viewportWidth: document.documentElement.clientWidth,
    }));
    expect(overflow.pageWidth, `${route} overflows at 390px`).toBeLessThanOrEqual(overflow.viewportWidth);
  }

  await page.setViewportSize({ width: 768, height: 900 });
  const tabletLayout = await page.evaluate(() => ({
    pageWidth: document.documentElement.scrollWidth,
    viewportWidth: document.documentElement.clientWidth,
  }));
  expect(tabletLayout.pageWidth).toBeLessThanOrEqual(tabletLayout.viewportWidth);
});