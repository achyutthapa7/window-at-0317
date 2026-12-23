import { describe, expect, it } from "vitest";
import { momentTransition, reportTransition, responseTransition } from "./transitions";

describe("moment transitions", () => {
  it("allows every 04 §4 decision from the review queue", () => {
    expect(momentTransition("pending", "approve")).toBe("approved");
    expect(momentTransition("pending", "reject")).toBe("rejected");
    expect(momentTransition("in_review", "hold")).toBe("held");
    expect(momentTransition("held", "request_changes")).toBe("changes_requested");
    expect(momentTransition("approved", "remove")).toBe("removed");
  });

  it("forbids changes out of terminal states and nonsense moves", () => {
    for (const action of [
      "review",
      "approve",
      "reject",
      "hold",
      "request_changes",
      "remove",
    ] as const) {
      expect(momentTransition("withdrawn", action)).toBeNull();
      expect(momentTransition("removed", action)).toBeNull();
    }
    expect(momentTransition("changes_requested", "approve")).toBeNull();
    expect(momentTransition("pending", "remove")).toBeNull();
    expect(momentTransition("approved", "approve")).toBeNull();
  });
});

describe("response and report transitions", () => {
  it("pre-moderates responses and only removes approved ones", () => {
    expect(responseTransition("pending", "approve")).toBe("approved");
    expect(responseTransition("approved", "remove")).toBe("removed");
    expect(responseTransition("rejected", "approve")).toBeNull();
    expect(responseTransition("pending", "remove")).toBeNull();
  });

  it("decides a report once", () => {
    expect(reportTransition("open", "action")).toBe("actioned");
    expect(reportTransition("open", "dismiss")).toBe("dismissed");
    expect(reportTransition("dismissed", "action")).toBeNull();
  });
});
