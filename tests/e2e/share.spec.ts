import { expect, test } from "@playwright/test";

test.describe("share links", () => {
  test("a moment page has canonical URL and its own preview image", async ({ page, request }) => {
    await page.goto("/m/2026-12-01");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/m\/2026-12-01$/);
    const og = await page.locator('meta[property="og:image"]').first().getAttribute("content");
    expect(og).toContain("/m/2026-12-01/opengraph-image");
    const image = await request.get(new URL(og!).pathname + new URL(og!).search);
    expect(image.status()).toBe(200);
    expect(image.headers()["content-type"]).toBe("image/png");
  });

  test("preview images for unreleased and unknown dates are real, identical PNGs", async ({
    page,
    request,
  }) => {
    // The image route has a build-hashed suffix: take it from a real page's metadata.
    await page.goto("/m/2026-12-01");
    const og = new URL(
      (await page.locator('meta[property="og:image"]').first().getAttribute("content"))!,
    );
    const imagePath = (date: string) => og.pathname.replace("2026-12-01", date);

    const api = await (await request.get("/api/release/current")).json();
    const next = new Date(Date.parse(api.nextReleaseAt)).toISOString().slice(0, 10);
    const responses = await Promise.all(
      [next, "1999-01-01", "2026-12-01"].map((d) => request.get(imagePath(d))),
    );
    for (const response of responses) {
      expect(response.status()).toBe(200);
      expect(response.headers()["content-type"]).toBe("image/png");
    }
    const [future, unknown, real] = await Promise.all(responses.map((r) => r.body()));
    expect(future!.equals(unknown!)).toBe(true);
    expect(real!.equals(unknown!)).toBe(false);
  });

  test("moment metadata never contains the story body", async ({ page }) => {
    await page.goto("/m/2026-12-01");
    const description = await page.locator('meta[name="description"]').getAttribute("content");
    expect(description).toBe("The window that opened on 1 December 2026 at 03:17 UTC.");
    expect(description).not.toContain("grandmother");
  });
});
