import { expect, test, type Page } from "@playwright/test";
import { E2E_OPERATOR_EMAIL } from "./global-setup";
import { asNewRequester } from "./requester";

async function requestLink(page: Page, email: string) {
  await page.goto("/editor/sign-in");
  await page.getByLabel("Operator email").fill(email);
  await page.getByRole("button", { name: "Email me a sign-in link" }).click();
  await expect(page.getByText("If that address belongs to an operator")).toBeVisible();
}

test.describe("operator authentication", () => {
  test.beforeEach(({ page }) => asNewRequester(page));

  test("unauthenticated visitors are sent to sign-in", async ({ page }) => {
    await page.goto("/editor");
    await expect(page).toHaveURL(/\/editor\/sign-in$/);
    await expect(page.getByRole("heading", { name: "Operator sign-in" })).toBeVisible();
  });

  test("a forged session cookie does not pass the gate", async ({ page, context, baseURL }) => {
    await context.addCookies([
      { name: "better-auth.session_token", value: "forged.value", url: baseURL! },
    ]);
    await page.goto("/editor");
    await expect(page).toHaveURL(/\/editor\/sign-in$/);
  });

  test("non-operators get the same answer and no link", async ({ page, request }) => {
    await requestLink(page, "stranger@example.test");
    const outbox = await request.get("/api/dev/outbox?email=stranger@example.test");
    expect(outbox.status()).toBe(404);
  });

  test("an operator signs in with a magic link and signs out", async ({ page, request }) => {
    await requestLink(page, E2E_OPERATOR_EMAIL);
    const outbox = await request.get(`/api/dev/outbox?email=${E2E_OPERATOR_EMAIL}`);
    expect(outbox.ok()).toBe(true);
    const { url } = (await outbox.json()) as { url: string };
    await page.goto(url);
    await expect(page).toHaveURL(/\/editor$/);
    await expect(page.getByText(`Signed in as ${E2E_OPERATOR_EMAIL}`)).toBeVisible();
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/editor\/sign-in$/);
    await page.goto("/editor");
    await expect(page).toHaveURL(/\/editor\/sign-in$/);
  });
});
