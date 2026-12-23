import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { asNewRequester } from "./requester";

const moment =
  "On the last night before I moved away, my neighbour left a jar of lemon pickle outside my door with a note that just said for the road. I never told her how much I cried on the train, or that I still keep the empty jar on my windowsill. ";

test.describe("Flow F: leave a moment", () => {
  test.beforeEach(({ page }) => asNewRequester(page));
  test("explains consent, validates, and returns a receipt code once", async ({ page }) => {
    await page.goto("/leave");
    await expect(page.getByRole("heading", { level: 1, name: "Leave a moment" })).toBeVisible();
    await expect(page.getByText("Publication is not guaranteed.", { exact: false })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    // Too short + no consent → field errors, nothing sent.
    await page.getByLabel("Your moment").fill("Too short.");
    await page.getByRole("button", { name: "Leave this moment" }).click();
    await expect(page.getByText(/needs at least 200 characters/)).toBeVisible();
    await expect(page.getByText(/confirm you agree/)).toBeVisible();

    await page.getByLabel("Your moment").fill(moment);
    await page.getByLabel("I understand and agree.").check();
    await page.getByRole("button", { name: "Leave this moment" }).click();
    await expect(
      page.getByRole("heading", { name: "Your moment has been received." }),
    ).toBeVisible();
    const code = await page.getByText(/^[A-Z2-9]{4}(-[A-Z2-9]{4}){3}$/).textContent();
    expect(code).toBeTruthy();

    // Receipt: waiting → withdraw.
    await page.goto("/leave/receipt");
    await page.getByLabel("Receipt code").fill(code!.toLowerCase());
    await page.getByRole("button", { name: "Check" }).click();
    await expect(page.getByText("waiting to be read")).toBeVisible();
    await page.getByRole("button", { name: "Withdraw my moment" }).click();
    await expect(page.getByText("You withdrew this moment.")).toBeVisible();
  });

  test("rejects contact details", async ({ page }) => {
    await page.goto("/leave");
    await page.getByLabel("Your moment").fill(`${moment} write to me at someone@example.com`);
    await page.getByLabel("I understand and agree.").check();
    await page.getByRole("button", { name: "Leave this moment" }).click();
    await expect(page.getByText("Please remove email addresses and phone numbers.")).toBeVisible();
  });

  test("unknown receipt codes reveal nothing", async ({ page }) => {
    await page.goto("/leave/receipt");
    await page.getByLabel("Receipt code").fill("AAAA-AAAA-AAAA-AAAA");
    await page.getByRole("button", { name: "Check" }).click();
    await expect(page.getByText("We could not find a moment with that code.")).toBeVisible();
  });
});
