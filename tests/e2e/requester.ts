import type { Page } from "@playwright/test";

/**
 * Every e2e browser shares 127.0.0.1, so tests that submit would share one
 * rate-limit bucket (3 moments/day) and fail by order. Give each test its own
 * requester via x-forwarded-for, which the app hashes like a real client IP.
 */
export async function asNewRequester(page: Page) {
  const octet = () => Math.floor(Math.random() * 254) + 1;
  await page.setExtraHTTPHeaders({
    "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}`,
  });
}
