import { expect, test, type Page } from "@playwright/test";

/**
 * CP46 (07 §6): daily-release echoes. What changes comes only from the public cycle
 * date; nothing of the day's moment reaches the echoes.
 */
test.use({
  storageState: {
    cookies: [],
    origins: [
      {
        origin: `http://localhost:${process.env.PORT ?? 3100}`,
        localStorage: [{ name: "w0317.simple", value: "1" }],
      },
    ],
  },
});

const things = (page: Page) =>
  page.locator("section").filter({ has: page.getByRole("heading", { name: "Things here" }) });
const thing = (page: Page, name: string) => things(page).getByRole("button", { name, exact: true });
const WEEKDAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTH = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

test("tonight's echoes follow the public cycle date and hold nothing of the moment", async ({
  page,
  request,
}) => {
  const api = await (await request.get("/api/release/current")).json();
  test.skip(!api.moment, "needs a released window");
  const cycleDate: string = api.cycleDate;
  const d = new Date(`${cycleDate}T00:00:00Z`);
  const even = Math.round(d.getTime() / 86_400_000) % 2 === 0;
  const panel = page.getByRole("region", { name: "What you noticed" });

  await page.goto("/room/rooftop");
  await thing(page, "Tonight's line in the notebook").click();
  await expect(
    panel.getByText(`${WEEKDAY[d.getUTCDay()]} ${d.getUTCDate()} ${MONTH[d.getUTCMonth()]}`),
  ).toBeVisible();
  const text = await panel.innerText();
  expect(text).not.toContain(api.moment.title);
  expect(text).not.toContain(api.moment.body.slice(0, 40));

  await page.goto("/room/203");
  await expect(thing(page, "A new print on the line")).toHaveCount(even ? 1 : 0);
  await page.goto("/room/905");
  await expect(thing(page, "The newest numbers")).toHaveCount(even ? 0 : 1);
});
