import { describe, expect, it } from "vitest";
import { toPublicResponse } from "./dto";

describe("toPublicResponse", () => {
  it("copies only the allow-listed fields", () => {
    const row = {
      id: "6f1c1f8e-0000-4000-8000-000000000000",
      body: "Thank you for this.",
      status: "approved",
      submitterHash: "secret-hash",
      submittedAt: new Date(),
      approvedAt: new Date(),
    };
    expect(toPublicResponse(row)).toEqual({ id: row.id, body: row.body });
  });
});
