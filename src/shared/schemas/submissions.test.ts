import { describe, expect, it } from "vitest";
import { momentSubmissionSchema, receiptCodeSchema, responseSubmissionSchema } from "./submissions";
import { normalizeText } from "./text";

const body = "This is a moment that is long enough. ".repeat(7);

describe("normalizeText", () => {
  it("removes control and bidi characters, unifies newlines, collapses blank lines", () => {
    expect(normalizeText("  a\u0000b\u202Ec\r\n\r\n\r\n\r\nd \n")).toBe("abc\n\nd");
  });
});

describe("momentSubmissionSchema", () => {
  it("accepts a valid moment and normalizes it", () => {
    const parsed = momentSubmissionSchema.parse({ body: `  ${body}  `, consent: "on", title: "" });
    expect(parsed.body).toBe(body.trim());
    expect(parsed.title).toBeUndefined();
  });

  it("requires consent and the length range", () => {
    expect(momentSubmissionSchema.safeParse({ body }).success).toBe(false);
    expect(momentSubmissionSchema.safeParse({ body: "too short", consent: "on" }).success).toBe(
      false,
    );
    expect(
      momentSubmissionSchema.safeParse({ body: "x".repeat(2001), consent: "on" }).success,
    ).toBe(false);
  });

  it("rejects links, emails, phone numbers and filled honeypots", () => {
    for (const extra of [
      " see https://spam.example",
      " mail me@example.com",
      " call +1 555 123 4567",
    ]) {
      expect(momentSubmissionSchema.safeParse({ body: body + extra, consent: "on" }).success).toBe(
        false,
      );
    }
    expect(momentSubmissionSchema.safeParse({ body, consent: "on", website: "x" }).success).toBe(
      false,
    );
  });
});

describe("responseSubmissionSchema", () => {
  it("bounds response length", () => {
    expect(
      responseSubmissionSchema.safeParse({ cycleDate: "2027-01-01", body: "Thank you." }).success,
    ).toBe(true);
    expect(
      responseSubmissionSchema.safeParse({ cycleDate: "2027-01-01", body: "x".repeat(501) })
        .success,
    ).toBe(false);
  });
});

describe("receiptCodeSchema", () => {
  it("accepts codes with any spacing or case", () => {
    expect(receiptCodeSchema.parse("abcd-efgh jkmn-pqrs")).toBe("ABCDEFGHJKMNPQRS");
    expect(receiptCodeSchema.safeParse("ABC").success).toBe(false);
  });
});

describe("message priority", () => {
  it("reports an email address as contact details, not as a link", () => {
    const result = momentSubmissionSchema.safeParse({
      body: `${body} someone@example.com`,
      consent: "on",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe(
      "Please remove email addresses and phone numbers.",
    );
  });
});
