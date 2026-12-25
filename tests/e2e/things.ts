import { expect, type Page } from "@playwright/test";

/**
 * "Things here" (CP40) in a room. Inside the 3D room the list folds behind a "Things
 * here" button (CP50); in simple view it is open. `thing` finds an item either way
 * (folded items count as present); `press` opens the fold when it is closed, then
 * activates the item (its panel opens), retrying a click lost before hydration.
 */
export const things = (page: Page) =>
  page
    .getByRole("region", { name: /Things here/ })
    .or(
      page
        .locator("section")
        .filter({ has: page.getByRole("heading", { name: "Things here", includeHidden: true }) }),
    );

export const thing = (page: Page, name: string) =>
  things(page).getByRole("listitem", { includeHidden: true }).getByRole("button", {
    name,
    exact: true,
    includeHidden: true,
  });

export async function openThings(page: Page) {
  // While one room's page gives way to the next, two lists can be on the page.
  const fold = things(page).locator('button[aria-controls$="-list"][aria-expanded="false"]');
  if (await fold.count())
    await fold
      .first()
      .click({ timeout: 8000 })
      .catch(() => undefined);
}

export async function press(page: Page, name: string) {
  const item = thing(page, name).first();
  // A click lands on a busy page slowly (software WebGL), so a timeout does not mean it
  // was lost: retry only while the item has not opened (a second click would close it).
  await expect(async () => {
    if ((await item.getAttribute("aria-expanded")) === "true") return;
    await openThings(page);
    await item.click({ timeout: 8000 }).catch(() => undefined);
    await expect(item).toHaveAttribute("aria-expanded", "true", { timeout: 4000 });
  }).toPass({ timeout: 90_000 });
}
