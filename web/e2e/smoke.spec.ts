import { expect, test } from "@playwright/test";

test("login and signup render cleanly with no horizontal overflow", async ({ page }) => {
  for (const route of ["/login", "/signup"]) {
    const res = await page.goto(route, { waitUntil: "networkidle" });
    expect(res?.status()).toBeLessThan(400);

    const overflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth;
    });
    expect(overflow, `horizontal overflow on ${route}`).toBe(false);
  }
});
