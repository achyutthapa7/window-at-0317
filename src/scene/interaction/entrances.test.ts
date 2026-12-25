import { afterEach, describe, expect, it } from "vitest";
import { entrances } from "./entrances";

afterEach(() => {
  entrances.hover(null);
  entrances.pointAt(null);
});

describe("entrances (CP50)", () => {
  it("lights the hovered entrance first, then the DOM's", () => {
    entrances.pointAt("404");
    expect(entrances.lit()).toBe("404");
    entrances.hover("602");
    expect(entrances.lit()).toBe("602");
    entrances.hover(null);
    expect(entrances.lit()).toBe("404");
  });

  it("queues one tap for the scene to take", () => {
    entrances.tap({ x: 0.1, y: -0.2 });
    expect(entrances.takeTap()).toEqual({ x: 0.1, y: -0.2 });
    expect(entrances.takeTap()).toBeNull();
    entrances.point({ x: 0, y: 0 });
    expect(entrances.pointer()).toEqual({ x: 0, y: 0 });
    entrances.point(null);
  });

  it("notifies only on a change and hands picks to every listener", () => {
    let changes = 0;
    const off = entrances.subscribe(() => void (changes += 1));
    entrances.hover("811");
    entrances.hover("811");
    expect(changes).toBe(1);
    off();
    const picked: string[] = [];
    const stop = entrances.onPick((r) => void picked.push(r));
    entrances.pick("905");
    stop();
    entrances.pick("203");
    expect(picked).toEqual(["905"]);
  });
});
