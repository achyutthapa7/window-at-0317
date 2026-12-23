import { describe, expect, it } from "vitest";
import { parseServerEnv } from "./env";

describe("parseServerEnv", () => {
  it("accepts postgres URLs", () => {
    expect(parseServerEnv({ DATABASE_URL: "postgres://u:p@localhost:5432/db" }).DATABASE_URL).toBe(
      "postgres://u:p@localhost:5432/db",
    );
    expect(() => parseServerEnv({ DATABASE_URL: "postgresql://h/db" })).not.toThrow();
  });

  it("rejects missing or non-postgres URLs", () => {
    expect(() => parseServerEnv({})).toThrow(/DATABASE_URL/);
    expect(() => parseServerEnv({ DATABASE_URL: "mysql://h/db" })).toThrow(/postgres/);
  });
});

describe("parseServerEnv secrets", () => {
  const url = "postgres://u:p@localhost/db";

  it("uses a development hash secret outside production and none in production", () => {
    expect(parseServerEnv({ DATABASE_URL: url }).ABUSE_HASH_SECRET.length).toBeGreaterThanOrEqual(
      32,
    );
    expect(() => parseServerEnv({ DATABASE_URL: url }, { production: true })).toThrow(
      /ABUSE_HASH_SECRET/,
    );
  });

  it("requires Turnstile in production only", () => {
    const secret = "x".repeat(40);
    expect(parseServerEnv({ DATABASE_URL: url }).TURNSTILE_SECRET_KEY).toBeUndefined();
    expect(() =>
      parseServerEnv(
        { DATABASE_URL: url, ABUSE_HASH_SECRET: secret, BETTER_AUTH_SECRET: secret },
        { production: true },
      ),
    ).toThrow(/TURNSTILE_SECRET_KEY/);
    expect(
      parseServerEnv(
        {
          DATABASE_URL: url,
          ABUSE_HASH_SECRET: secret,
          BETTER_AUTH_SECRET: secret,
          TURNSTILE_SECRET_KEY: "t",
          CRON_SECRET: secret,
        },
        { production: true },
      ).TURNSTILE_SECRET_KEY,
    ).toBe("t");
  });

  it("requires an auth secret in production and pairs the GitHub credentials", () => {
    const secret = "x".repeat(40);
    expect(parseServerEnv({ DATABASE_URL: url }).BETTER_AUTH_SECRET).toBeTruthy();
    expect(() =>
      parseServerEnv(
        { DATABASE_URL: url, ABUSE_HASH_SECRET: secret, TURNSTILE_SECRET_KEY: "t" },
        { production: true },
      ),
    ).toThrow(/BETTER_AUTH_SECRET/);
    expect(() => parseServerEnv({ DATABASE_URL: url, GITHUB_CLIENT_ID: "id" })).toThrow(
      /GITHUB_CLIENT_SECRET/,
    );
  });

  it("requires a cron secret in production", () => {
    const secret = "x".repeat(40);
    expect(() =>
      parseServerEnv(
        {
          DATABASE_URL: url,
          ABUSE_HASH_SECRET: secret,
          BETTER_AUTH_SECRET: secret,
          TURNSTILE_SECRET_KEY: "t",
        },
        { production: true },
      ),
    ).toThrow(/CRON_SECRET/);
  });
});
