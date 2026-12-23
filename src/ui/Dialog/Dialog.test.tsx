// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { Dialog } from "./Dialog";

// jsdom does not implement <dialog> modality; emulate the parts we rely on.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});
afterEach(cleanup);

function Harness() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Report
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Report this moment">
        <p>Body</p>
      </Dialog>
      <output>{open ? "open" : "closed"}</output>
    </>
  );
}

describe("Dialog", () => {
  it("opens with an accessible name and returns focus to the trigger on close", () => {
    render(<Harness />);
    const trigger = screen.getByRole("button", { name: "Report" });
    trigger.focus();
    fireEvent.click(trigger);

    const dialog = screen.getByRole("dialog", { name: "Report this moment" });
    expect(dialog.hasAttribute("open")).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(dialog.hasAttribute("open")).toBe(false);
    expect(screen.getByRole("status").textContent).toBe("closed");
    expect(document.activeElement).toBe(trigger);
  });

  it("closes on backdrop click but not on clicks inside the panel", () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Report" }));
    const dialog = screen.getByRole("dialog");

    fireEvent.click(screen.getByText("Body"));
    expect(dialog.hasAttribute("open")).toBe(true);

    fireEvent.click(dialog);
    expect(dialog.hasAttribute("open")).toBe(false);
  });
});
