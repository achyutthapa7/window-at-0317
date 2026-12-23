// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { TextArea } from "./TextArea";

afterEach(cleanup);

describe("TextArea", () => {
  it("links label, hint and counter, and flags over-length input", () => {
    render(<TextArea label="Your moment" hint="No names or contact details." maxLength={10} />);
    const field = screen.getByLabelText("Your moment");
    expect(field.getAttribute("aria-describedby")?.split(" ")).toHaveLength(2);
    expect(screen.getByText("0 / 10")).toBeTruthy();

    fireEvent.change(field, { target: { value: "eleven char" } });
    expect(screen.getByText("11 / 10")).toBeTruthy();
    expect(field.getAttribute("aria-invalid")).toBe("true");
  });

  it("exposes the error message as a description", () => {
    render(<TextArea label="Response" error="Please write something first." />);
    const field = screen.getByLabelText("Response");
    expect(field.getAttribute("aria-invalid")).toBe("true");
    expect(field.getAttribute("aria-describedby")).toContain("error");
  });
});
