import { expect, type Page } from "@playwright/test";
import { E2E_OPERATOR_EMAIL } from "./global-setup";

/** Signs the page in as the e2e operator through the dev magic-link outbox. */
export async function signInAsOperator(page: Page) {
  await page.goto("/editor/sign-in");
  await page.getByLabel("Operator email").fill(E2E_OPERATOR_EMAIL);
  await page.getByRole("button", { name: "Email me a sign-in link" }).click();
  await expect(page.getByText("If that address belongs to an operator")).toBeVisible();
  const outbox = await page.request.get(`/api/dev/outbox?email=${E2E_OPERATOR_EMAIL}`);
  const { url } = (await outbox.json()) as { url: string };
  await page.goto(url);
  await expect(page).toHaveURL(/\/editor$/);
}
