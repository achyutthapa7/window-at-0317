import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * CP48 (07 §13, Gate G1b): the explorable building's DOM side meets WCAG 2.2 AA, and
 * the whole 307 chain can be completed with the keyboard alone (no pointer, simple
 * view), as every explorable thing has a DOM twin (CLAUDE.md invariant).
 */
const PORT = process.env.PORT ?? 3100;
test.use({
  storageState: {
    cookies: [],
    origins: [
      { origin: `http://localhost:${PORT}`, localStorage: [{ name: "w0317.simple", value: "1" }] },
    ],
  },
});

const ROOMS = ["602", "404", "811", "203", "905", "stairwell", "rooftop", "307"];

async function violations(page: Page) {
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  return result.violations.map(
    (v) => `${v.impact} ${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`,
  );
}

test.describe("axe on every space (CP48)", () => {
  for (const room of ROOMS) {
    test(`/room/${room}`, async ({ page }) => {
      await page.goto(`/room/${room}`);
      await page.waitForLoadState("networkidle");
      expect(await violations(page)).toEqual([]);
    });
  }

  test("an open panel and the notebook", async ({ page }) => {
    await page.goto("/room/602");
    await page.getByRole("button", { name: "The notes on the wall", exact: true }).click();
    expect(await violations(page)).toEqual([]);
    await page.getByRole("button", { name: "Notebook" }).click();
    await expect(page.getByRole("dialog", { name: "Things you noticed" })).toBeVisible();
    expect(await violations(page)).toEqual([]);
  });
});

/** Moves focus forward with Tab until the named control has it, then presses Enter. */
async function activate(page: Page, role: "button" | "link", name: string) {
  const target = page.getByRole(role, { name, exact: true }).first();
  for (let i = 0; i < 80; i += 1) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((el) => el === document.activeElement).catch(() => false)) {
      await page.keyboard.press("Enter");
      return;
    }
  }
  throw new Error(`could not reach ${role} "${name}" with Tab`);
}

test("the whole 307 chain with the keyboard alone (CP48)", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop-chromium", "a keyboard run on desktop is enough");
  test.setTimeout(180_000);
  const panel = page.getByRole("region", { name: "What you noticed" });
  const steps: [string, string[]][] = [
    ["203", ["The enlarger", "The print in the tray"]],
    ["811", ["The bundles of letters", "The letter set apart"]],
    ["stairwell", ["The mailbox with no name", "The ledge below 307's box"]],
    ["905", ["The tuning dial", "Wait for seventeen past"]],
    ["404", ["The sideboard drawer", "The calendar", "The key at the back of the drawer"]],
  ];
  for (const [room, names] of steps) {
    await page.goto(`/room/${room}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    for (const name of names) {
      await activate(page, "button", name);
      await expect(panel.getByRole("heading", { level: 3 })).toBeVisible();
    }
  }
  await page.goto("/room/stairwell");
  await activate(page, "button", "The door on the third floor");
  await expect(panel.getByText(/thin line of warm light/)).toBeVisible();
  await activate(page, "link", "Go into 307");
  await expect(page).toHaveURL(/\/room\/307$/);
  await expect(page.getByRole("heading", { level: 1, name: "Apartment 307" })).toBeVisible();
  await activate(page, "button", "The lamp");
  await activate(page, "button", "The note under the lamp");
  await expect(panel.getByText(/Leave the light on for them/)).toBeVisible();
});
