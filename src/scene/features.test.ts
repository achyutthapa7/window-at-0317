import { describe, expect, it } from "vitest";
import { ALL_FEATURES, featuresFromOff } from "./features";

describe("featuresFromOff", () => {
  it("enables everything by default and turns off only the listed elements", () => {
    expect(featuresFromOff(null)).toEqual(ALL_FEATURES);
    expect(featuresFromOff("post,fog,nonsense")).toEqual({
      ...ALL_FEATURES,
      post: false,
      fog: false,
    });
  });
});
