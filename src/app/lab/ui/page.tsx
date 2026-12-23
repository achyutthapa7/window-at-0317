import type { Metadata } from "next";
import { Button } from "@/ui/Button/Button";
import { TextArea } from "@/ui/TextArea/TextArea";
import { TextLink } from "@/ui/TextLink/TextLink";
import { VisuallyHidden } from "@/ui/VisuallyHidden/VisuallyHidden";
import { DialogDemo } from "./DialogDemo";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "Lab · UI", robots: { index: false } };

const swatches = [
  "night-950",
  "night-900",
  "night-800",
  "slate-600",
  "steel-400",
  "amber-400",
  "amber-300",
  "paper-200",
  "paper-100",
  "color-danger",
];

const typeScale = ["display", "2xl", "xl", "lg", "reading", "base", "sm", "xs"];

const SoundIcon = (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.25">
    <path d="M3 8h3l4-3v10l-4-3H3z" />
    <path d="M13 7.5a3.5 3.5 0 010 5M15.5 5a7 7 0 010 10" />
  </svg>
);

export default function LabUiPage() {
  return (
    <main className={styles.page}>
      <h1 className={styles.h1}>Design system</h1>

      <section className={styles.section} aria-labelledby="colors">
        <h2 id="colors">Color</h2>
        <ul className={styles.swatches}>
          {swatches.map((name) => (
            <li key={name}>
              <span className={styles.chip} style={{ background: `var(--${name})` }} />
              <code>--{name}</code>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="type">
        <h2 id="type">Type</h2>
        {typeScale.map((step) => (
          <p
            key={step}
            style={{
              fontSize: `var(--text-${step})`,
              fontFamily: step === "display" || step === "2xl" ? "var(--font-display)" : undefined,
            }}
          >
            {step}: The window opened at 03:17
          </p>
        ))}
        <p className={styles.reading}>
          Reading measure. My grandmother kept a lamp in the kitchen window every night for the
          fishing boats, long after the last one had stopped going out. When I asked her why, she
          said someone might still be finding their way home. I think about that lamp whenever I am
          lost.
        </p>
      </section>

      <section className={styles.section} aria-labelledby="controls">
        <h2 id="controls">Controls</h2>
        <div className={styles.row}>
          <Button variant="primary">Leave a moment</Button>
          <Button>Reveal another response</Button>
          <Button disabled>Disabled</Button>
          <Button icon={SoundIcon} label="Turn sound on" />
          <Button icon={SoundIcon}>
            Sound <VisuallyHidden>is off</VisuallyHidden>
          </Button>
        </div>
        <div className={styles.row}>
          <TextLink href="/">Return to the building</TextLink>
          <TextLink href="/" tone="muted">
            How it works
          </TextLink>
        </div>
        <div className={styles.row}>
          <DialogDemo />
        </div>
      </section>

      <section className={styles.section} aria-labelledby="fields">
        <h2 id="fields">Fields</h2>
        <TextArea
          label="Your moment"
          hint="Please leave out names, addresses and anything that could identify someone."
          maxLength={2000}
          name="body"
        />
        <TextArea
          label="Response"
          maxLength={500}
          error="Please write something first."
          name="response"
        />
      </section>
    </main>
  );
}
