import { Cormorant_Garamond, Inter } from "next/font/google";

/**
 * Provisional typefaces (docs/TECHNICAL_DECISIONS.md D17, open question Q13).
 * They are final only after the visual evaluation in CP13/CP15. next/font self-hosts
 * the files at build time, so visitors make no requests to third-party font services.
 */
export const displayFace = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-display-face",
});

export const bodyFace = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-body-face",
});

export const fontVariables = `${displayFace.variable} ${bodyFace.variable}`;
