import { describe, expect, it } from "vitest";
import { parsePublicEnv } from "./env";

describe("parsePublicEnv", () => {
  it("applies defaults when variables are unset or empty", () => {
    expect(parsePublicEnv({})).toEqual({
      NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
      NEXT_PUBLIC_ASSET_BASE_URL: "/assets",
    });
    expect(parsePublicEnv({ NEXT_PUBLIC_SITE_URL: "" }).NEXT_PUBLIC_SITE_URL).toBe(
      "http://localhost:3000",
    );
  });

  it("accepts a CDN asset origin", () => {
    const env = parsePublicEnv({
      NEXT_PUBLIC_SITE_URL: "https://example.org",
      NEXT_PUBLIC_ASSET_BASE_URL: "https://assets.example.org",
    });
    expect(env.NEXT_PUBLIC_ASSET_BASE_URL).toBe("https://assets.example.org");
  });

  it("rejects an invalid site URL", () => {
    expect(() => parsePublicEnv({ NEXT_PUBLIC_SITE_URL: "not a url" })).toThrow(
      /NEXT_PUBLIC_SITE_URL/,
    );
  });

  it("rejects an asset base URL with a trailing slash", () => {
    expect(() => parsePublicEnv({ NEXT_PUBLIC_ASSET_BASE_URL: "/assets/" })).toThrow(
      /trailing slash|must not end with a slash/,
    );
  });
});
