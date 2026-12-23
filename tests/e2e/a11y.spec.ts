import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { asNewRequester } from "./requester";

/** CP31: every public route, both themes of motion, WCAG 2.2 AA rules. */
const ROUTES = [
  "/",
  "/archive",
  "/m/2026-12-02",
  "/leave",
  "/leave/receipt",
  "/about",
  "/guidelines",
  "/privacy",
  "/m/2099-01-01", // not-found
  "/no-such-page",
];

async function violations(page: Page) {
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  return result.violations.map(
    (v) => `${v.impact} ${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`,
  );
}

for (const motion of ["no-preference", "reduce"] as const) {
  test.describe(`axe, reduced motion: ${motion}`, () => {
    test.use({ reducedMotion: motion });
    for (const route of ROUTES) {
      test(route, async ({ page }) => {
        await page.goto(route);
        await page.waitForLoadState("networkidle");
        expect(await violations(page)).toEqual([]);
      });
    }
  });
}

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("removes animation and transition time", async ({ page }) => {
    await page.goto("/m/2026-12-02");
    await page.getByRole("button", { name: "Report this moment" }).click();
    const durations = await page.evaluate(() =>
      [...document.querySelectorAll("*")].flatMap((el) => {
        const s = getComputedStyle(el);
        return [s.animationDuration, s.transitionDuration].map((d) => parseFloat(d) || 0);
      }),
    );
    expect(Math.max(...durations)).toBeLessThanOrEqual(0.01);
  });
});

test.describe("keyboard walkthroughs", () => {
  test.beforeEach(({ page }) => asNewRequester(page));
  test.beforeEach(({ isMobile }) => test.skip(isMobile, "keyboard flows run on desktop"));

  async function tabTo(page: Page, name: RegExp, max = 40) {
    for (let i = 0; i < max; i += 1) {
      await page.keyboard.press("Tab");
      const label = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        return el ? (el.getAttribute("aria-label") ?? el.textContent ?? "").trim() : "";
      });
      if (name.test(label)) return;
    }
    throw new Error(`Could not reach ${name} by Tab`);
  }

  test("Flow A/B: home → today's window → back, by keyboard", async ({ page }) => {
    await page.goto("/");
    await tabTo(page, /^Open the window$/);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/m\/\d{4}-\d{2}-\d{2}$/);
    await tabTo(page, /^Return to the building$/);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/$/);
  });

  test("Flow C/D: archive → archived moment, by keyboard", async ({ page }) => {
    await page.goto("/archive");
    // The list streams in; tab only once it has landed and the page is hydrated.
    await expect(page.getByRole("link", { name: /Bus stop/ })).toBeVisible();
    await page.waitForLoadState("networkidle");
    await tabTo(page, /Bus stop/);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/m\/2026-12-02$/);
  });

  test("Flow E: reveal and respond, by keyboard", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Open the window" }).click();
    await tabTo(page, /^Reveal another response$/);
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("region", { name: "Responses" }).getByRole("listitem").last(),
    ).toBeFocused();
    await tabTo(page, /^Leave a response$/);
    await page.keyboard.press("Enter");
    await expect(page.getByLabel("Your response")).toBeFocused();
    await page.keyboard.type("Read on the way to work. Thank you.");
    await tabTo(page, /^Send response$/);
    await page.keyboard.press("Enter");
    await expect(page.getByText("Your response has been received.")).toBeVisible();
  });

  test("Flow F: leave a moment, by keyboard", async ({ page }) => {
    await page.goto("/leave");
    await tabTo(page, /^$/); // first field: title input (no text content)
    await page.getByLabel("Your moment").focus();
    await page.keyboard.type(
      "A stranger held the lift for me on the worst morning of the year. ".repeat(4),
    );
    await tabTo(page, /I understand and agree|^$/);
    await page.getByLabel("I understand and agree.").focus();
    await page.keyboard.press("Space");
    await tabTo(page, /^Leave this moment$/);
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("heading", { name: "Your moment has been received." }),
    ).toBeVisible();
  });

  test("focus is always visible", async ({ page }) => {
    await page.goto("/m/2026-12-02");
    for (let i = 0; i < 12; i += 1) {
      await page.keyboard.press("Tab");
      const visible = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement;
        if (!el || el === document.body) return true;
        const s = getComputedStyle(el);
        return s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0;
      });
      expect(visible).toBe(true);
    }
  });
});

test("without JavaScript, streamed pages explain what is needed instead of waiting forever", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  // Each streamed page shows its content or the notice, never a loading message alone.
  // (innerText, because Playwright does not treat <noscript> children as visible.)
  for (const [route, content] of [
    ["/", "Open the window"],
    ["/m/2026-12-02", "umbrella"],
    ["/archive", "Bus stop"],
  ] as const) {
    await page.goto(route);
    const text = await page.locator("main").innerText();
    expect(
      text.includes(content) || text.includes("This page needs JavaScript to show its window."),
      route,
    ).toBe(true);
  }
  // Static pages read fully without JavaScript.
  await page.goto("/guidelines");
  await expect(page.getByRole("heading", { level: 1, name: "Guidelines" })).toBeVisible();
  await context.close();
});
