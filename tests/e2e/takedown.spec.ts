import { expect, test } from "@playwright/test";
import pg from "pg";
import { E2E_DATABASE_URL } from "./global-setup";
import { signInAsOperator } from "./operator";
import { asNewRequester } from "./requester";

/** A private, already-released fixture per project, so no shared window changes. */
async function releasedFixture(cycleDate: string, slot: string) {
  const client = new pg.Client({ connectionString: E2E_DATABASE_URL });
  await client.connect();
  const { rows } = await client.query<{ id: string }>(
    `insert into moments (title, body, original_body, source, status)
     values ($1, 'A takedown fixture body.', 'x', 'editorial', 'approved') returning id`,
    [`Fixture: takedown ${cycleDate}`],
  );
  await client.query(
    "insert into releases (cycle_date, moment_id, window_slot) values ($1, $2, $3)",
    [cycleDate, rows[0]!.id, slot],
  );
  await client.end();
  return rows[0]!.id;
}

const PROJECTS: Record<string, [string, string]> = {
  "desktop-chromium": ["2020-01-01", "WIN_F11_B09_A"],
  "mobile-chromium": ["2020-01-02", "WIN_F11_B08_A"],
  "mobile-webkit": ["2020-01-03", "WIN_F11_B07_A"],
};

test("emergency takedown removes a published moment from public pages at once", async ({
  page,
}) => {
  await asNewRequester(page);
  const [cycleDate, slot] = PROJECTS[test.info().project.name]!;
  const id = await releasedFixture(cycleDate, slot);
  await page.goto(`/m/${cycleDate}`);
  await expect(page.getByText("A takedown fixture body.")).toBeVisible();

  await signInAsOperator(page);
  await page.goto(`/editor/submissions/${id}`);
  await page.getByLabel("Type TAKE DOWN to confirm").fill("TAKE DOWN");
  await page.getByRole("button", { name: "Take down now" }).click();
  await expect(page.getByText("Status: removed")).toBeVisible();

  await page.goto(`/m/${cycleDate}`);
  await expect(page.getByText("A takedown fixture body.")).toHaveCount(0);
  await page.goto("/archive");
  await expect(page.getByText(`Fixture: takedown ${cycleDate}`)).toHaveCount(0);
  await page.goto("/editor/audit");
  await expect(page.getByRole("cell", { name: "takedown" }).first()).toBeVisible();
});

test("the schedule shows 30 cycles and the reserve", async ({ page }) => {
  await asNewRequester(page);
  await signInAsOperator(page);
  await page.goto("/editor/schedule");
  await expect(page.getByRole("heading", { name: "Schedule" })).toBeVisible();
  await expect(page.locator("tbody tr")).toHaveCount(30);
  await expect(
    page.getByRole("region", { name: "Reserve queue" }).getByText("Fixture: Reserve"),
  ).toBeVisible();
});
