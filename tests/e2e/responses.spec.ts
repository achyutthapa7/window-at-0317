import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { asNewRequester } from "./requester";

async function openToday(page: Page) {
  await page.goto("/");
  await page.getByRole("link", { name: "Open the window" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

test.describe("Flow E: responses", () => {
  test.beforeEach(({ page }) => asNewRequester(page));
  test("shows three, reveals one more at a time, and never shows pending ones", async ({
    page,
  }) => {
    await openToday(page);
    const section = page.getByRole("region", { name: "Responses" });
    const items = section.getByRole("listitem");
    await expect(items).toHaveCount(3);
    await expect(page.getByText("PENDING FIXTURE")).toHaveCount(0);
    // No counts, avatars or ranking.
    await expect(section.getByText(/\d+ responses?/i)).toHaveCount(0);
    await expect(section.locator("img")).toHaveCount(0);

    await section.getByRole("button", { name: "Reveal another response" }).click();
    await expect(items).toHaveCount(4);
    await expect(items.last()).toBeFocused();
    await expect(section.getByRole("button", { name: "Reveal another response" })).toHaveCount(0);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });

  test("the story stays dominant over responses", async ({ page }) => {
    await openToday(page);
    const story = page.locator("article > div p").first();
    const response = page.getByRole("region", { name: "Responses" }).locator("li p").first();
    const size = (l: typeof story) => l.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(await size(story)).toBeGreaterThan(await size(response));
    const storyBox = await page.locator("article").boundingBox();
    const responsesBox = await page.getByRole("region", { name: "Responses" }).boundingBox();
    expect(responsesBox!.y).toBeGreaterThan(storyBox!.y + storyBox!.height - 1);
  });

  test("submits a response for moderation with a calm confirmation", async ({ page }) => {
    await openToday(page);
    await page.getByRole("button", { name: "Leave a response" }).click();
    const field = page.getByLabel("Your response");
    await expect(field).toBeFocused();
    await expect(page.getByText("Responses are read before they appear")).toBeVisible();
    await field.fill("Visit https://example.com");
    await page.getByRole("button", { name: "Send response" }).click();
    await expect(page.getByText("Please remove links.")).toBeVisible();
    await field.fill("This made me call my brother tonight.");
    await page.getByRole("button", { name: "Send response" }).click();
    await expect(page.getByText("Your response has been received.")).toBeVisible();
    // Pre-moderated: it does not appear publicly.
    await page.reload();
    await expect(page.getByText("This made me call my brother tonight.")).toHaveCount(0);
  });

  test("archived moments show responses closed; API hides unreleased dates", async ({
    page,
    request,
  }) => {
    await page.goto("/m/2026-12-01");
    await expect(page.getByText("No responses are shown here yet.")).toBeVisible();
    await expect(page.getByText("Responses closed when the next window opened.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Leave a response" })).toHaveCount(0);

    const future = await request.get("/api/moments/2099-01-01/responses");
    const unknown = await request.get("/api/moments/nonsense/responses");
    expect(future.status()).toBe(404);
    expect(await future.text()).toBe(await unknown.text());
  });
});
