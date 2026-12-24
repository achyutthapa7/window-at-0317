// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setAnalyticsTransport } from "@/shared/analytics/track";
import { ResponseList } from "./ResponseList";

const r = (n: number) => ({ id: `id-${n}`, body: `Response ${n}` });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("ResponseList", () => {
  it("shows an intentional empty state", () => {
    render(<ResponseList cycleDate="2027-01-01" initial={{ responses: [], hasMore: false }} />);
    expect(screen.getByText(/No responses are shown here yet/)).toBeTruthy();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("reveals one more response at a time, then hides the button", async () => {
    const fetchMock = vi.fn(async () => Response.json({ responses: [r(4)], hasMore: false }));
    vi.stubGlobal("fetch", fetchMock);
    const events: unknown[] = [];
    setAnalyticsTransport((e) => void events.push(e));
    render(
      <ResponseList
        cycleDate="2027-01-01"
        initial={{ responses: [r(1), r(2), r(3)], hasMore: true }}
      />,
    );
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    fireEvent.click(screen.getByRole("button", { name: "Reveal another response" }));
    await waitFor(() => expect(screen.getAllByRole("listitem")).toHaveLength(4));
    expect(fetchMock).toHaveBeenCalledWith("/api/moments/2027-01-01/responses?offset=3&limit=1");
    expect(screen.queryByRole("button", { name: "Reveal another response" })).toBeNull();
    // Focus moves in a passive effect after the commit.
    await waitFor(() => expect(document.activeElement?.tagName).toBe("LI"));
    expect(document.activeElement?.textContent).toContain("Response 4");
    // CP33: one aggregate event, no response text.
    expect(events).toEqual([{ name: "response_revealed", cycleDate: "2027-01-01" }]);
    setAnalyticsTransport(null);
  });

  it("keeps what is shown and offers a retry when revealing fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 503 })),
    );
    render(<ResponseList cycleDate="2027-01-01" initial={{ responses: [r(1)], hasMore: true }} />);
    fireEvent.click(screen.getByRole("button", { name: "Reveal another response" }));
    await waitFor(() => expect(screen.getByRole("alert")).toBeTruthy());
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Reveal another response" })).toBeTruthy();
  });
});
