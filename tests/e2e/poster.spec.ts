import { expect, test } from "@playwright/test";

/** CP11: the poster is the first paint; the site works without WebGL. */

test("the poster is the first-paint (LCP) image on /", async ({ page, browserName }) => {
  await page.goto("/");
  const img = page.getByTestId("poster").first().locator("img");
  await expect(img).toBeVisible();
  await expect
    .poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0))
    .toBe(true);
  test.skip(browserName !== "chromium", "LCP entries are Chromium-only");
  const lcp = await page.evaluate(
    () =>
      new Promise<{ tag: string; inPoster: boolean; time: number }>((resolve) => {
        new PerformanceObserver((list) => {
          const last = list.getEntries().at(-1) as PerformanceEntry & { element?: Element };
          resolve({
            tag: last.element?.tagName ?? "",
            inPoster: Boolean(last.element?.closest("[data-testid=poster]")),
            time: last.startTime,
          });
        }).observe({ type: "largest-contentful-paint", buffered: true });
      }),
  );
  // Chromium credits the full-viewport poster, the headline or the lede, depending on
  // the viewport (it discounts background-like images). All are in the server-rendered
  // first paint; what matters is that nothing waits for the 3D.
  expect(lcp.inPoster || ["H1", "P"].includes(lcp.tag), JSON.stringify(lcp)).toBe(true);
  expect(lcp.time).toBeLessThan(2_500); // "good" LCP
  test.info().annotations.push({ type: "LCP ms", description: lcp.time.toFixed(0) });
});

test.describe("without WebGL", () => {
  // What a device without WebGL presents to the page, in every browser engine.
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        id: string,
        ...rest: unknown[]
      ) {
        if (/^(experimental-)?webgl2?$/.test(id)) return null;
        return (original as (...a: unknown[]) => RenderingContext | null).call(this, id, ...rest);
      } as typeof original;
    });
  });

  test("the home is navigable and links to tonight's window", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("poster").first().locator("img")).toBeVisible();
    await expect(page.getByRole("link", { name: "Open the window" })).toBeVisible();
    await page.getByRole("link", { name: "Archive" }).first().click();
    await expect(page).toHaveURL(/\/archive$/);
  });

  test("the shell falls back to the static poster with a selectable current window", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "desktop-chromium", "one run is enough");
    await page.goto("/lab/shell");
    await page.waitForFunction(() => window.__shellTier === "static", null, { timeout: 30_000 });
    await expect(page.locator("canvas")).toHaveCount(0);
    const hotspot = page.getByTestId("hotspot-desktop");
    await expect(hotspot).toBeVisible();
    await hotspot.click();
    await expect(page).toHaveURL(/\/m\/mock$/);
  });
});

test.describe("with WebGL", () => {
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== "desktop-chromium", "one WebGL run is enough");
    test.setTimeout(120_000);
  });

  test("the poster fades into the scene once the building has rendered", async ({ page }) => {
    await page.goto("/lab/shell?tier=low");
    const shell = page.locator("[data-stage-state]");
    await expect(shell).toHaveAttribute("data-stage-state", "poster");
    await expect(shell).toHaveAttribute("data-stage-state", "scene", { timeout: 90_000 });
    await expect(page.locator("canvas")).toHaveCount(1);
  });

  test("a lost WebGL context falls back to the static poster", async ({ page }) => {
    await page.goto("/lab/shell?tier=low");
    const shell = page.locator("[data-stage-state]");
    await expect(shell).toHaveAttribute("data-stage-state", "scene", { timeout: 90_000 });
    await page.evaluate(() => {
      const gl = document.querySelector("canvas")?.getContext("webgl2");
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    });
    await expect(shell).toHaveAttribute("data-tier", "static");
    await expect(page.getByTestId("hotspot-desktop")).toBeVisible();
  });
});
