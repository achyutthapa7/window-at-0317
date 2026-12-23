import { expect, test } from "@playwright/test";

test.describe("foundation smoke", () => {
  test("home renders the editorial frame without errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    await page.goto("/");

    await expect(page).toHaveTitle("The Window at 03:17");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "One building. One window. One moment. Every day.",
    );
    await expect(page.getByText("Daily at 03:17 UTC")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("layout does not overflow horizontally", async ({ page }) => {
    await page.goto("/");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("skip link is the first focusable element", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard navigation is checked on desktop");
    await page.goto("/");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  });

  test("unknown routes show the not-found state with a way back", async ({ page }) => {
    const response = await page.goto("/no-such-window");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "There is no window here." })).toBeVisible();
    await expect(page.getByRole("link", { name: "Return to the building" })).toHaveAttribute(
      "href",
      "/",
    );
  });
});

test.describe("navigation chrome", () => {
  test("is present on every experience page and marks the current page", async ({ page }) => {
    for (const [path, name] of [
      ["/leave", "Leave a moment"],
      ["/about", "About"],
    ] as const) {
      await page.goto(path);
      const nav = page.getByRole("navigation", { name: "Main" });
      await expect(nav.getByRole("link", { name })).toHaveAttribute("aria-current", "page");
      await expect(page.getByRole("link", { name: "The Window at 03:17" })).toHaveAttribute(
        "href",
        "/",
      );
    }
  });
});
