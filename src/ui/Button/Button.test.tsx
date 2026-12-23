// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Button } from "./Button";

afterEach(cleanup);

describe("Button", () => {
  it("defaults to type=button so it never submits forms by accident", () => {
    render(<Button>Leave a moment</Button>);
    expect(screen.getByRole("button").getAttribute("type")).toBe("button");
  });

  it("uses the label as accessible name for icon-only buttons", () => {
    render(<Button icon={<svg />} label="Sound on" />);
    expect(screen.getByRole("button", { name: "Sound on" })).toBeTruthy();
  });

  it("refuses icon-only buttons without a label", () => {
    expect(() => render(<Button icon={<svg />} />)).toThrow(/label/);
  });
});
