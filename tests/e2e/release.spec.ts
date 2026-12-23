import { expect, test } from "@playwright/test";

/**
 * Global release behaviour against the seeded e2e database (current cycle +
 * one UNRELEASED next-cycle fixture whose text announces a leak).
 */
const LEAK = "UNRELEASED FIXTURE";

test.describe("global daily window", () => {
  for (const timezoneId of ["Asia/Kathmandu", "Europe/Berlin", "America/Los_Angeles"]) {
    test.describe(timezoneId, () => {
      test.use({ timezoneId });
      test("shows the same current window and never the unreleased one", async ({ page }) => {
        await page.goto("/");
        const link = page.getByRole("link", { name: "Open the window" });
        await expect(link).toBeVisible();
        expect(await link.getAttribute("href")).toMatch(/^\/m\/\d{4}-\d{2}-\d{2}$/);
        await expect(page.getByText("Fixture: Tonight's window")).toBeVisible();
        expect(await page.content()).not.toContain(LEAK);
      });
    });
  }

  test("refresh keeps the same moment, and the reader shows it fully", async ({ page }) => {
    await page.goto("/");
    const href = await page.getByRole("link", { name: "Open the window" }).getAttribute("href");
    await page.reload();
    expect(await page.getByRole("link", { name: "Open the window" }).getAttribute("href")).toBe(
      href,
    );
    await page.goto(href!);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Fixture: Tonight's window");
    await expect(page.getByText("Today\u2019s window")).toBeVisible();
    await expect(page.getByText("Editorial story")).toBeVisible();
  });

  test("an archived moment opens in the same reader, marked as archived", async ({ page }) => {
    await page.goto("/m/2026-12-01");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Fixture: The kitchen lamp");
    await expect(page.getByText("From the archive")).toBeVisible();
  });

  test("unreleased and unknown dates look identical and leak nothing", async ({
    page,
    request,
  }) => {
    const api = await (await request.get("/api/release/current")).json();
    const next = new Date(Date.parse(api.nextReleaseAt)).toISOString().slice(0, 10);
    for (const path of [`/m/${next}`, "/m/1999-01-01", "/m/not-a-date"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: "There is no window here." })).toBeVisible();
      expect(await page.content()).not.toContain(LEAK);
    }
  });

  test("release API: shape, no leak, and a cache lifetime that cannot cross 03:17", async ({
    request,
  }) => {
    const response = await request.get("/api/release/current");
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(Object.keys(body).sort()).toEqual([
      "cycleDate",
      "moment",
      "nextReleaseAt",
      "serverNow",
      "state",
    ]);
    expect(Object.keys(body.moment).sort()).toEqual(
      ["body", "cycleDate", "releasedAt", "source", "title", "windowSlot"].sort(),
    );
    expect(JSON.stringify(body)).not.toContain(LEAK);
    expect(new Date(body.nextReleaseAt).getUTCHours()).toBe(3);
    expect(new Date(body.nextReleaseAt).getUTCMinutes()).toBe(17);
    const cacheControl = response.headers()["cache-control"] ?? "";
    expect(cacheControl).not.toContain("stale-while-revalidate");
    const sMaxAge = Number(/s-maxage=(\d+)/.exec(cacheControl)?.[1] ?? 0);
    const untilNext = (Date.parse(body.nextReleaseAt) - Date.parse(body.serverNow)) / 1000;
    expect(sMaxAge).toBeLessThanOrEqual(Math.min(60, untilNext));
  });
});
