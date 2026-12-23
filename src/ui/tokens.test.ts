import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const css = readFileSync(fileURLToPath(new URL("./tokens.css", import.meta.url)), "utf8");

function hex(name: string): string {
  const match = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!match?.[1]) throw new Error(`token --${name} is not a 6-digit hex color`);
  return match[1];
}

function luminance(color: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

// Text roles on every dark surface they can appear on. AA body = 4.5, AAA = 7.
const surfaces = ["night-950", "night-900", "night-800"];
const requirements: Array<[text: string, min: number]> = [
  ["paper-100", 7], // story text: AAA
  ["paper-200", 7], // secondary reading text: AAA
  ["steel-400", 4.5], // muted UI text: AA
  ["amber-400", 4.5], // eyebrow / accent text: AA
  ["color-danger", 4.5], // validation messages: AA
];

describe("design token contrast (WCAG 2.x)", () => {
  for (const surface of surfaces) {
    for (const [text, min] of requirements) {
      it(`${text} on ${surface} ≥ ${min}:1`, () => {
        expect(contrast(hex(text), hex(surface))).toBeGreaterThanOrEqual(min);
      });
    }
  }

  it("primary button text (night-950 on paper-100) ≥ 7:1", () => {
    expect(contrast(hex("night-950"), hex("paper-100"))).toBeGreaterThanOrEqual(7);
  });
});
