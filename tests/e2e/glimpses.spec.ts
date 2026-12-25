import { expect, test } from "@playwright/test";

/**
 * CP58 (D87): the building's other lit windows have a keyboard and no-WebGL route (DOM
 * twins, CLAUDE.md): the home directory lists them by what is in them, never by number.
 * Runs in the suite's default simple view.
 */
test("a glimpse opens from the directory by keyboard, is fiction, and steps back", async ({
  page,
}) => {
  await page.goto("/");
  const item = page.getByRole("button", { name: "A chessboard on the fourth floor" });
  await item.focus();
  await page.keyboard.press("Enter");
  const panel = page.getByRole("region", { name: "A chessboard on the fourth floor" });
  await expect(panel).toBeVisible();
  await expect(panel.getByText("Fiction — part of the building")).toBeVisible();
  await expect(panel.getByText(/plays chess against nobody/)).toBeVisible();
  await expect(
    panel.getByRole("heading", { name: "A chessboard on the fourth floor" }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);

  await page.getByRole("button", { name: "A radio on a windowsill" }).click();
  await page.getByRole("button", { name: "Step back" }).click();
  await expect(page.getByRole("region", { name: "A radio on a windowsill" })).toHaveCount(0);
});

test("the directory names windows by what is in them, not by apartment number", async ({
  page,
}) => {
  await page.goto("/");
  const list = page.getByRole("heading", { name: /Through other windows/ });
  await expect(list).toBeVisible();
  const names = await page.locator("nav").filter({ has: list }).getByRole("button").allInnerTexts();
  expect(names.length).toBe(12);
  for (const n of names) expect(n).not.toMatch(/\b\d{3}\b/);
});
