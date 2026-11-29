import { test, expect } from "./helpers.js";

// One page per menu category and per dish / non-alcoholic drink, for Google.
test.describe("Menu search pages", () => {
  test("SEOP-01 sitemap lists the category and dish pages", async ({ request }) => {
    const xml = await (await request.get("/sitemap.xml")).text();
    for (const path of ["/menu/steaks-mains", "/menu/steaks-mains/tenderloin", "/menu/pizza/margherita", "/menu/coffee-tea", "/menu/craft-beer", "/christmas"]) expect(xml).toContain(path);
    expect(xml).not.toContain("/menu/craft-beer/"); // alcohol: category page only
    expect((xml.match(/<loc>/g) || []).length).toBeGreaterThan(100);
  });

  test("SEOP-02 a dish page is pre-built with its own title, canonical and Google data", async ({ request }) => {
    const html = await (await request.get("/menu/steaks-mains/tenderloin")).text();
    expect(html).toMatch(/<title>[^<]*Tenderloin[^<]*\| BrewGrillz/);
    expect(html).toContain('rel="canonical" href="https://www.brewgrillz.sg/menu/steaks-mains/tenderloin"');
    expect(html).toContain('"@type":"MenuItem"');
    expect(html).toContain('"priceCurrency":"SGD"');
  });

  test("SEOP-03 add a dish to the order from its page", async ({ page }) => {
    await page.goto("/menu/starters/chicken-wings");
    await expect(page.locator("h1")).toContainText("Chicken Wings");
    await page.getByRole("button", { name: "Add to order" }).click();
    await expect(page.locator(".dpage__added")).toContainText("Added 1 ×");
  });

  test("SEOP-04 menu → category page → dish page", async ({ page }) => {
    await page.goto("/menu");
    await page.locator(".mcat__page").first().click();
    await expect(page).toHaveURL(/\/menu\/starters$/);
    await expect(page.locator("h1")).toContainText("Starters");
    await page.waitForTimeout(1200); // let the page transition finish
    await page.locator(".seo-body .dish").first().press("Enter"); // keyboard: avoids the smooth-scroll moving the card mid-click
    await expect(page).toHaveURL(/\/menu\/starters\/[a-z-]+$/);
  });

  test("SEOP-05 an address that isn't a dish answers 404, so Google doesn't index it", async ({ request }) => {
    expect((await request.get("/menu/pizza/not-a-real-pizza")).status()).toBe(404);
  });
});
