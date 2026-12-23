import type { Metadata } from "next";
import { LabScene } from "./LabScene";

export const metadata: Metadata = { title: "Lab · Scene", robots: { index: false } };

/** Dev-only scene sandbox (CP03): fixed establishing shot, temporary neutral light. */
export default function LabScenePage() {
  return <LabScene />;
}
