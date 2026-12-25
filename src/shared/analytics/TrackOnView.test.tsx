// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AnalyticsEvent } from "./events";
import { TrackView, TrackWhenSeen } from "./TrackOnView";
import { setAnalyticsTransport } from "./track";
import { useTrack } from "./useTrack";

let seen: AnalyticsEvent[] = [];
beforeEach(() => {
  seen = [];
  setAnalyticsTransport((e) => void seen.push(e));
});
afterEach(() => {
  cleanup();
  setAnalyticsTransport(null);
  vi.unstubAllGlobals();
});

function Probe({ event }: { event: AnalyticsEvent | null }) {
  useTrack(event);
  return null;
}

describe("analytics wiring (CP33)", () => {
  it("sends a rendered event once, also across re-renders", () => {
    const event = { name: "window_opened", cycleDate: "2027-01-01", current: true } as const;
    const { rerender } = render(<TrackView event={event} />);
    rerender(<TrackView event={{ ...event }} />);
    expect(seen).toEqual([event]);
  });

  it("waits for an event, then sends a different one once", () => {
    const { rerender } = render(<Probe event={null} />);
    expect(seen).toEqual([]);
    rerender(<Probe event={{ name: "submission_sent" }} />);
    rerender(<Probe event={{ name: "submission_sent" }} />);
    rerender(<Probe event={{ name: "report_sent", target: "moment" }} />);
    expect(seen).toEqual([{ name: "submission_sent" }, { name: "report_sent", target: "moment" }]);
  });

  it("sends reader_completed only when the end of the reader is seen", () => {
    let fire: (hit: boolean) => void = () => {};
    const disconnect = vi.fn();
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(cb: (entries: { isIntersecting: boolean }[]) => void) {
          fire = (hit) => cb([{ isIntersecting: hit }]);
        }
        observe() {}
        disconnect = disconnect;
      },
    );
    const { container } = render(
      <TrackWhenSeen event={{ name: "reader_completed", cycleDate: "2027-01-01" }} />,
    );
    expect(container.querySelector("[aria-hidden='true']")).not.toBeNull();
    act(() => fire(false));
    expect(seen).toEqual([]);
    act(() => fire(true));
    expect(seen).toEqual([{ name: "reader_completed", cycleDate: "2027-01-01" }]);
    expect(disconnect).toHaveBeenCalled();
  });

  it("drops events outside the vocabulary even through the hook", () => {
    render(<Probe event={{ name: "submission_sent", body: "my story" } as never} />);
    expect(seen).toEqual([]);
  });
});
