import { describe, expect, it } from "vitest";
import { formatCycleDate } from "./format";

describe("formatCycleDate", () => {
  it("formats the UTC cycle date regardless of the runtime time zone", () => {
    expect(formatCycleDate("2027-01-14")).toBe("14 January 2027");
    expect(formatCycleDate("2028-02-29")).toBe("29 February 2028");
  });
});
