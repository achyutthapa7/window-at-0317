import { expect, test, type Page } from "@playwright/test";
import { press, thing } from "./things";
import { floorPicker } from "./floors";

const SIMPLE = "w0317.simple"; // src/experience/simpleMode.ts SIMPLE_KEY

/**
 * CP40: discoveries and the notebook (07 §5): device-only, no gamification.
 * These flows go through "Things here", so they run in the suite's default simple view
 * (playwright.config.ts): a live scene in every parallel test starved the CPU and lost
 * clicks on a laptop. The "with WebGL" group below opts back into the scene.
 */

/**
 * Clicks `trigger` until the hidden `revealed` thing shows. 203, 905 and the roof gain
 * tonight's echo once the public context arrives (CP46), and a click that lands before
 * hydration is lost; it never clicks again once revealed, so a toggle is not undone.
 * One press can take a while on a phone with WebGL (it may open the fold first, CP50).
 */
async function reveal(page: Page, trigger: string, revealed: string) {
  await expect(async () => {
    if ((await thing(page, revealed).count()) === 0) await press(page, trigger);
    await expect(thing(page, revealed)).toHaveCount(1, { timeout: 4000 });
  }).toPass({ timeout: 90_000 });
}

test("notice a thing, re-read it in the notebook, and it survives a reload", async ({ page }) => {
  await page.goto("/room/602");
  await expect(thing(page, "The margin of the diary")).toHaveCount(0); // hidden until revealed
  await press(page, "The notes on the wall");
  const panel = page.getByRole("region", { name: "What you noticed" });
  await expect(panel.getByRole("heading", { name: "Notes on the wall" })).toBeVisible();
  await expect(panel.getByText("Fiction — part of the building")).toBeVisible();

  await page.getByRole("button", { name: "Notebook" }).click();
  await expect(page).toHaveURL(/\?notebook$/);
  const dialog = page.getByRole("dialog", { name: "Things you noticed" });
  await expect(dialog.getByRole("heading", { name: "Apartment 602" })).toBeVisible();
  await expect(dialog.getByRole("heading", { name: "Notes on the wall" })).toBeVisible();
  const text = (await dialog.innerText()).replace(/\d{2}:\d{2}/g, "");
  expect(text).not.toMatch(/%|\b\d+\s*(\/|of)\s*\d+\b|badge|points|score/i);
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/room\/602$/);

  await page.reload();
  await page.getByRole("button", { name: "Notebook" }).click();
  await expect(
    page.getByRole("dialog", { name: "Things you noticed" }).getByText("Notes on the wall"),
  ).toBeVisible();
});

test("the desk lamp reveals the margin, which points to 307", async ({ page }) => {
  await page.goto("/room/602");
  await press(page, "The desk lamp");
  await press(page, "The margin of the diary");
  await expect(
    page.getByRole("region", { name: "What you noticed" }).getByText(/307 has been empty/),
  ).toBeVisible();
});

test("602: the nightstand drawer holds her ID card (CP51)", async ({ page }) => {
  await page.goto("/room/602");
  await expect(thing(page, "The card on the lanyard")).toHaveCount(0);
  await reveal(page, "The nightstand drawer", "The card on the lanyard");
  await press(page, "The card on the lanyard");
  await expect(
    page.getByRole("region", { name: "What you noticed" }).getByText(/Night Sister, Ward 6/),
  ).toBeVisible();
});

test("811: the drawer with no pull stays shut until the magnifier finds its seam (CP54)", async ({
  page,
}) => {
  const panel = page.getByRole("region", { name: "What you noticed" });
  await page.goto("/room/811");
  await press(page, "The drawer with no pull");
  await expect(panel.getByText(/does not move/)).toBeVisible();
  await expect(panel.getByText(/6\.17 on the dial/)).toHaveCount(0);
  await press(page, "The magnifying glass");
  await press(page, "The drawer with no pull");
  await expect(panel.getByText(/6\.17 on the dial/)).toBeVisible();
});

test("the notebook names the rooms you have been in, with no count (CP54)", async ({ page }) => {
  await page.goto("/room/602");
  await press(page, "The notes on the wall");
  await page.goto("/room/404");
  await press(page, "The two cups");
  await page.getByRole("button", { name: "Notebook" }).click();
  const dialog = page.getByRole("dialog", { name: "Things you noticed" });
  await expect(dialog.getByText(/Rooms you have been in:/)).toBeVisible();
  await expect(dialog.getByText(/Apartment 602, Apartment 404\./)).toBeVisible();
});

test("after a night in 307, 602 and 404 are not quite the same (CP54)", async ({ page }) => {
  await page.goto("/room/602");
  await expect(thing(page, "The window across the dark")).toHaveCount(0);
  await page.evaluate(() =>
    window.localStorage.setItem(
      "w0317.found",
      JSON.stringify({ v: 1, found: [], visited: [{ space: "307", at: 1798168620000 }] }),
    ),
  );
  await page.reload();
  await press(page, "The window across the dark");
  await expect(
    page.getByRole("region", { name: "What you noticed" }).getByText(/someone is waiting up/),
  ).toBeVisible();
  await page.goto("/room/404");
  await expect(thing(page, "The second cup")).toHaveCount(1);
});

test("203: the enlarger develops the print of 307 (CP42)", async ({ page }) => {
  await page.goto("/room/203");
  await expect(thing(page, "The print in the tray")).toHaveCount(0);
  await reveal(page, "The enlarger", "The print in the tray");
  await press(page, "The print in the tray");
  await expect(
    page.getByRole("region", { name: "What you noticed" }).getByText(/307\. 03:17/),
  ).toBeVisible();
});

test("905's voice and 404's calendar open the way to the key tag (CP41–CP42)", async ({ page }) => {
  const panel = page.getByRole("region", { name: "What you noticed" });
  await page.goto("/room/905");
  await expect(thing(page, "Wait for seventeen past")).toHaveCount(0);
  await reveal(page, "The tuning dial", "Wait for seventeen past");
  await press(page, "Wait for seventeen past");
  await expect(panel.getByText(/One seven\. Zero three/)).toBeVisible();

  await page.goto("/room/404");
  const key = thing(page, "The key at the back of the drawer");
  await press(page, "The sideboard drawer");
  await expect(panel.getByText(/slipped to the very back/)).toBeVisible();
  await expect(key).toHaveCount(0); // revealed, but the calendar is not read yet
  await press(page, "The calendar");
  await key.click();
  await expect(panel.getByText(/“307”/)).toBeVisible();
});

test("without the radio's voice, the key tag stays out of reach", async ({ page }) => {
  await page.goto("/room/404");
  await press(page, "The sideboard drawer");
  await press(page, "The calendar");
  await expect(thing(page, "The key at the back of the drawer")).toHaveCount(0);
});

test("811: the bundles of letters lead to the letter to 307 (CP41)", async ({ page }) => {
  await page.goto("/room/811");
  await expect(thing(page, "The letter set apart")).toHaveCount(0);
  await press(page, "The desk lamp");
  await press(page, "The bundles of letters");
  await press(page, "The letter set apart");
  await expect(
    page
      .getByRole("region", { name: "What you noticed" })
      .getByText(/Apartment 307, this building/),
  ).toBeVisible();
  await page.getByRole("button", { name: "Notebook" }).click();
  const dialog = page.getByRole("dialog", { name: "Things you noticed" });
  await expect(dialog.getByRole("heading", { name: "Apartment 811" })).toBeVisible();
  await expect(dialog.getByRole("heading", { name: "The letter to 307" })).toBeVisible();
});

test("811's letter shows a key-shaped mark below 307's mailbox (CP43, 07 §5 step 3)", async ({
  page,
}) => {
  await page.goto("/room/stairwell");
  await expect(thing(page, "The mailbox with no name")).toHaveCount(1);
  await expect(thing(page, "The ledge below 307's box")).toHaveCount(0);
  await page.goto("/room/811");
  await press(page, "The bundles of letters");
  await press(page, "The letter set apart");
  await page.goto("/room/stairwell");
  await press(page, "The ledge below 307's box");
  await expect(
    page.getByRole("region", { name: "What you noticed" }).getByText(/a clean shape/),
  ).toBeVisible();
});

test("the roof's telescope looks back at the third floor (CP43)", async ({ page }) => {
  await page.goto("/room/rooftop");
  await expect(thing(page, "Look through the telescope")).toHaveCount(0);
  await reveal(page, "The telescope", "Look through the telescope");
  await press(page, "Look through the telescope");
  await expect(
    page
      .getByRole("region", { name: "What you noticed" })
      .getByText(/except one on the third floor/),
  ).toBeVisible();
});

/**
 * CP44 (07 §5): the whole clue chain, through every room's "Things here" (the keyboard
 * and no-WebGL route), ends at 307's door in the stairwell, then inside 307.
 */
async function completeChain(page: Page, webgl = false) {
  const panel = page.getByRole("region", { name: "What you noticed" });
  // With WebGL, the rooms of the chain are walked in simple view (their 3D is covered by
  // the room specs); the scene comes back for 307.
  if (webgl) {
    await page.goto("/");
    await page.evaluate((key) => localStorage.setItem(key, "1"), SIMPLE);
  }
  const steps: [string, string[]][] = [
    ["203", ["The enlarger", "The print in the tray"]],
    ["811", ["The bundles of letters", "The letter set apart"]],
    ["stairwell", ["The mailbox with no name", "The ledge below 307's box"]],
    ["905", ["The tuning dial", "Wait for seventeen past"]],
    ["404", ["The sideboard drawer", "The calendar", "The key at the back of the drawer"]],
  ];
  for (const [room, names] of steps) {
    await page.goto(`/room/${room}`);
    // 203 and 905 gain an echo after hydration (CP46): wait out the first reveal.
    const [first, next, ...more] = names;
    let rest = names;
    if ((room === "203" || room === "905") && first && next) {
      await reveal(page, first, next);
      rest = [next, ...more];
    }
    for (const name of rest) await press(page, name);
  }
  await expect(panel.getByText(/“307”/)).toBeVisible();
  await page.goto("/room/stairwell");
  await press(page, "The door on the third floor");
  await expect(panel.getByText(/thin line of warm light/)).toBeVisible();
  await panel.getByRole("link", { name: "Go into 307" }).click();
  await expect(page).toHaveURL(/\/room\/307$/);
  await expect(page.getByRole("heading", { level: 1, name: "Apartment 307" })).toBeVisible();
  // CP62: with WebGL the whole chain is walked in simple view (a click on the software-
  // rendered 3D stairwell was lost under full-suite load), and 307, now open on this
  // device, is then loaded again with the scene on.
  if (webgl) {
    await page.evaluate((key) => localStorage.removeItem(key), SIMPLE);
    await page.goto("/room/307");
  }
}

test.describe("the 307 chain in simple view (CP44)", () => {
  test("completes from the first print to the note in 307, and stays open", async ({ page }) => {
    await page.goto("/room/307");
    await expect(page.getByRole("heading", { level: 1, name: "A locked door" })).toBeVisible();
    await completeChain(page);
    await expect(page.locator("[data-stage] canvas")).toHaveCount(0);
    await expect(thing(page, "The note under the lamp")).toHaveCount(0);
    await press(page, "The lamp");
    await press(page, "The note under the lamp");
    const panel = page.getByRole("region", { name: "What you noticed" });
    await expect(panel.getByText(/Leave the light on for them/)).toBeVisible();
    await expect(panel.getByText("Fiction — part of the building")).toBeVisible();
    // 307 joins the floor picker, and stays open after a reload.
    await page.goto("/room/stairwell");
    await expect(
      (await floorPicker(page)).getByRole("link", {
        name: "Floor 3 · Apartment 307",
      }),
    ).toBeVisible();
    await page.goto("/room/307");
    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: "Apartment 307" })).toBeVisible();
    await page.getByRole("button", { name: "Notebook" }).click();
    const dialog = page.getByRole("dialog", { name: "Things you noticed" });
    await expect(dialog.getByRole("heading", { name: "Apartment 307" })).toBeVisible();
  });

  test("without the key tag, 307's door gives no way in", async ({ page }) => {
    await page.goto("/room/stairwell");
    await press(page, "The door on the third floor");
    const panel = page.getByRole("region", { name: "What you noticed" });
    await expect(panel.getByText(/The door is locked/)).toBeVisible();
    await expect(panel.getByRole("link", { name: "Go into 307" })).toHaveCount(0);
  });
});

test("the notebook's empty state, and no button before the first discovery", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Notebook" })).toHaveCount(0);
  await page.goto("/?notebook");
  await expect(
    page
      .getByRole("dialog", { name: "Things you noticed" })
      .getByText("You haven't noticed anything yet."),
  ).toBeVisible();
});

test.describe("with WebGL", () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== "desktop-chromium", "one WebGL run is enough");
    test.setTimeout(240_000);
  });

  test("the 307 chain ends inside the 3D room 307 (CP44)", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width: 1280, height: 720 });
    await completeChain(page, true);
    const stands = page.getByRole("navigation", { name: "Where to stand" });
    await expect(stands).toBeVisible({ timeout: 120_000 });
    await stands.getByRole("button", { name: "The table" }).click();
    await press(page, "The lamp");
    await press(page, "The note under the lamp");
    await expect(
      page.getByRole("region", { name: "What you noticed" }).getByText(/Leave the light on/),
    ).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("tapping the notes in the 3D room notices them", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/room/602");
    const stands = page.getByRole("navigation", { name: "Where to stand" });
    await expect(stands).toBeVisible({ timeout: 120_000 });
    await stands.getByRole("button", { name: "The desk" }).click();
    await page.waitForTimeout(4000); // the move between standpoints settles
    await page.mouse.click(665, 365); // the notes, centre of the desk view
    await expect(
      page.getByRole("region", { name: "What you noticed" }).getByRole("heading", {
        name: "Notes on the wall",
      }),
    ).toBeVisible({ timeout: 20_000 });
  });
});
