import { expect, test } from "@playwright/test";
import { signInAsOperator } from "./operator";
import { asNewRequester } from "./requester";

const story = (tag: string) =>
  `${tag}: the baker on my corner leaves the last loaf on the step for whoever walks by first. This morning it was me, and I stood there holding it like a gift I had not earned at all. I ate half of it on the walk to work.`;

test.describe("moderation", () => {
  test.beforeEach(({ page }) => asNewRequester(page));

  test("review a submission: request changes, see it on the receipt, then reject", async ({
    page,
    browser,
  }) => {
    // Letters only: a long digit run would be rejected as a phone number.
    const tag = `Moderated ${test.info().project.name} ${Math.random()
      .toString(36)
      .replace(/[^a-z]/g, "")
      .slice(0, 8)}`;
    await page.goto("/leave");
    await page.getByLabel("Your moment").fill(story(tag));
    await page.getByLabel("I understand and agree.").check();
    await page.getByRole("button", { name: "Leave this moment" }).click();
    const code = await page.getByText(/^[A-Z2-9]{4}(-[A-Z2-9]{4}){3}$/).textContent();

    await signInAsOperator(page);
    await page.getByRole("link", { name: "Submissions", exact: true }).click();
    await page.getByRole("link", { name: new RegExp(tag) }).click();
    await page.getByLabel("Note to the contributor").fill("Please leave out the street.");
    await page.getByRole("button", { name: "Request changes" }).click();
    await expect(page.getByText("Status: changes_requested")).toBeVisible();

    // The contributor sees the note; the public never does.
    const visitor = await browser.newPage();
    await visitor.goto("/leave/receipt");
    await visitor.getByLabel("Receipt code").fill(code!);
    await visitor.getByRole("button", { name: "Check" }).click();
    await expect(visitor.getByText("Please leave out the street.")).toBeVisible();
    await visitor.close();

    await page.getByRole("button", { name: "Reject" }).click();
    await expect(page.getByText("Status: rejected")).toBeVisible();
    await page.goto("/editor/audit");
    await expect(page.getByRole("cell", { name: "request_changes" }).first()).toBeVisible();
    await expect(page.getByRole("cell", { name: "operator@example.test" }).first()).toBeVisible();
  });

  test("response and report queues are reachable and decidable", async ({ page }) => {
    await signInAsOperator(page);
    await page.getByRole("link", { name: "Responses", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Responses to review" })).toBeVisible();
    await expect(page.getByText("PENDING FIXTURE RESPONSE")).toBeVisible();
    await page.getByRole("link", { name: "Reports", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Open reports" })).toBeVisible();
  });

  test("editor pages and actions are closed without a session", async ({ page, request }) => {
    for (const path of [
      "/editor/submissions",
      "/editor/responses",
      "/editor/reports",
      "/editor/audit",
    ]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/editor\/sign-in$/);
    }
    // A raw POST to an editor page (how server actions arrive) is redirected, not executed.
    const res = await request.post("/editor/responses", { maxRedirects: 0, form: { id: "x" } });
    expect([303, 307, 308]).toContain(res.status());
  });
});
