import { expect, test } from "@playwright/test";
import { E2E_CRON_SECRET } from "../../playwright.config";

test.describe("operations endpoints", () => {
  test("health reports database reachability and nothing else", async ({ request }) => {
    const res = await request.get("/api/health");
    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(res.headers()["cache-control"]).toBe("no-store");
  });

  test("the release guard refuses missing or wrong secrets", async ({ request }) => {
    expect((await request.post("/api/cron/release-guard")).status()).toBe(401);
    const wrong = await request.post("/api/cron/release-guard", {
      headers: { authorization: "Bearer nope" },
    });
    expect(wrong.status()).toBe(401);
  });

  test("the release guard runs with the secret and reports the schedule", async ({ request }) => {
    test.skip(test.info().project.name !== "desktop-chromium", "one run is enough");
    const res = await request.get("/api/cron/release-guard", {
      headers: { authorization: `Bearer ${E2E_CRON_SECRET}` },
    });
    expect(res.status()).toBe(200);
    const report = (await res.json()) as { current: string; emptyCycles: string[] };
    expect(report.current).toBe("open");
    expect(Array.isArray(report.emptyCycles)).toBe(true);
  });
});
