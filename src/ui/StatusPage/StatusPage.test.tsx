// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { StatusPage } from "./StatusPage";

afterEach(cleanup);

describe("StatusPage", () => {
  it("renders a single main landmark with a level-one heading", () => {
    render(<StatusPage eyebrow="Not found" title="There is no window here." />);
    expect(screen.getByRole("main")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("There is no window here.");
  });

  it("omits the optional regions when they are not provided", () => {
    const { container } = render(<StatusPage eyebrow="E" title="T" />);
    expect(container.querySelectorAll("main > div > *")).toHaveLength(2);
  });
});
