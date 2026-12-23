import { describe, expect, it } from "vitest";
import { analyticsEvent, fpsToBucket } from "./events";
import { track } from "./track";

describe("analytics events", () => {
  it("accept only the closed vocabulary", () => {
    expect(
      analyticsEvent.safeParse({ name: "window_opened", cycleDate: "2027-01-01", current: true })
        .success,
    ).toBe(true);
    expect(
      analyticsEvent.safeParse({
        name: "window_opened",
        cycleDate: "2027-01-01",
        current: true,
        text: "hello",
      }).success,
    ).toBe(false);
    expect(analyticsEvent.safeParse({ name: "submission_sent", body: "my story" }).success).toBe(
      false,
    );
    expect(analyticsEvent.safeParse({ name: "search", query: "x" }).success).toBe(false);
  });

  it("buckets FPS", () => {
    expect([12, 25, 40, 50, 60].map(fpsToBucket)).toEqual([
      "<20",
      "20-30",
      "30-45",
      "45-60",
      "60+",
    ]);
  });

  it("track drops anything outside the vocabulary before the transport sees it", () => {
    const seen: unknown[] = [];
    const send = (e: unknown) => void seen.push(e);
    track({ name: "report_sent", target: "moment" }, send);
    track({ name: "report_sent", target: "moment", note: "secret" } as never, send);
    expect(seen).toEqual([{ name: "report_sent", target: "moment" }]);
  });
});
