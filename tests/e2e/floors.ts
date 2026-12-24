import { expect, type Page } from "@playwright/test";

/**
 * The stairwell's floor picker (CP43). On a narrow portrait screen the list folds
 * behind a "Floors" button (CP48); this opens it when it is folded, and returns the nav.
 */
export async function floorPicker(page: Page) {
  const nav = page.getByRole("navigation", { name: "Floors" });
  await nav.waitFor();
  const toggle = nav.getByRole("button", { name: "Floors", exact: true });
  if (await toggle.isVisible()) {
    // Retried: a click before hydration does nothing.
    await expect(async () => {
      if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
      await expect(toggle).toHaveAttribute("aria-expanded", "true", { timeout: 1000 });
    }).toPass({ timeout: 30_000 });
  }
  return nav;
}
