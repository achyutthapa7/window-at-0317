import { expect, test, type Page } from "@playwright/test";

/** CP38: the bounded exterior orbit (07 §2, §8) on the real home route. */
test.use({ storageState: { cookies: [], origins: [] } });

test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "desktop-chromium", "one WebGL run is enough");
  test.setTimeout(240_000);
});

async function scene(page: Page) {
  await page.goto("/");
  const shell = page.locator("[data-stage-state]");
  await expect(shell).toHaveAttribute("data-stage-state", "scene", { timeout: 90_000 });
  return page.locator("[data-stage] canvas");
}

const back = (page: Page) => page.getByRole("button", { name: "Back to the building" });

test("drag orbits the building; the hint fades; Back returns home", async ({ page }) => {
  const canvas = await scene(page);
  const hint = page.getByText(/Drag to look around/);
  await expect(hint).toBeVisible();
  await expect(back(page)).toHaveCount(0);

  const box = (await canvas.boundingBox())!;
  const x = box.x + box.width * 0.5;
  const y = box.y + box.height * 0.25;
  await page.mouse.move(x, y);
  await page.mouse.down();
  // Few large steps: each synthetic move waits for a software-GL frame.
  for (let i = 1; i <= 3; i++) await page.mouse.move(x + i * 100, y);
  await page.mouse.up();

  await expect(back(page)).toBeVisible();
  await expect(hint).toHaveAttribute("data-hidden", "");
  await expect(page).toHaveURL(/\/$/); // a drag is not a window click

  await back(page).click();
  await expect(back(page)).toHaveCount(0, { timeout: 60_000 });
});

test("keyboard orbit: arrows enter orbit, Escape returns", async ({ page }) => {
  await scene(page);
  await page.locator("body").press("ArrowLeft");
  await page.locator("body").press("ArrowLeft");
  await expect(back(page)).toBeVisible();
  await page.locator("body").press("+");
  await page.locator("body").press("Escape");
  await expect(back(page)).toHaveCount(0, { timeout: 60_000 });
});

test("orbit controls stay off the archive and in simple view", async ({ page }) => {
  await scene(page);
  await page
    .getByRole("navigation")
    .getByRole("link", { name: /archive/i })
    .first()
    .click();
  await expect(page).toHaveURL(/\/archive$/);
  await expect(page.getByText(/Drag to look around/)).toHaveCount(0);
  await page.goto("/");
  await page.getByRole("button", { name: "Simple view" }).click();
  await expect(page.getByText(/Drag to look around/)).toHaveCount(0);
});
