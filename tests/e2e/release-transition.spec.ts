import { expect, test } from "@playwright/test";

test.describe("Flow C: live release", () => {
  test("shows 03:17 UTC with a labelled local equivalent", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("03:17 UTC", { exact: true })).toBeVisible();
    await expect(page.getByText(/\(\d{2}:\d{2} your local time\)/)).toBeVisible();
  });

  test.describe("Kathmandu", () => {
    test.use({ timezoneId: "Asia/Kathmandu" });
    test("local equivalent of 03:17 UTC is 09:02", async ({ page }) => {
      await page.goto("/");
      await expect(page.getByText("(09:02 your local time)")).toBeVisible();
    });
  });

  test("a client clock pushed past 03:17 cannot open the next window", async ({ page }) => {
    const api = await (await page.request.get("/api/release/current")).json();
    await page.clock.install({ time: new Date(api.serverNow) });
    await page.goto("/");
    const before = await page.getByRole("link", { name: "Open the window" }).getAttribute("href");
    await page.clock.fastForward(
      Date.parse(api.nextReleaseAt) - Date.parse(api.serverNow) + 120_000,
    );
    await page.clock.runFor(120_000);
    await expect(
      page.getByRole("status").filter({ hasText: "A new window has opened." }),
    ).toHaveCount(0);
    expect(await page.getByRole("link", { name: "Open the window" }).getAttribute("href")).toBe(
      before,
    );
    expect(await page.content()).not.toContain("UNRELEASED FIXTURE");
  });

  test("when the server confirms a new cycle, readers get a quiet notice, not a redirect", async ({
    page,
  }) => {
    const real = await (await page.request.get("/api/release/current")).json();
    await page.clock.install({ time: new Date(real.serverNow) });
    await page.goto(`/m/${real.cycleDate}`);
    await expect(page.getByText(/your local time/)).toBeVisible();

    // From now on the server (simulated) reports the next cycle.
    const next = { ...real, cycleDate: "2099-01-01", serverNow: real.nextReleaseAt };
    await page.route("**/api/release/current", (route) => route.fulfill({ json: next }));
    await page.clock.fastForward(Date.parse(real.nextReleaseAt) - Date.parse(real.serverNow));

    // Keep fake time flowing (as real time would) until the server-confirmed change lands.
    // The watcher re-arms long waits every 10 min, and React schedules re-renders outside
    // the fake clock, so a single jump is not enough: advance in small steps.
    const notice = page.getByRole("link", { name: "Visit it" });
    await expect(async () => {
      await page.clock.runFor(5_000);
      await expect(notice).toBeVisible({ timeout: 250 });
    }).toPass({ timeout: 30_000 });
    await expect(page.getByRole("link", { name: "Visit it" })).toHaveAttribute(
      "href",
      "/m/2099-01-01",
    );
    await expect(page).toHaveURL(new RegExp(`/m/${real.cycleDate}$`));
  });
});
