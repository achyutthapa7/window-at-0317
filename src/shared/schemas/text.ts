/**
 * Normalization applied to every piece of visitor-written text before validation:
 * Unicode NFC, no control characters except newlines, unified line endings, no
 * trailing spaces, at most one blank line in a row, trimmed.
 */
export function normalizeText(input: string): string {
  return input
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(
      /[\u0000-\u0009\u000B-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g,
      "",
    )
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const URL_PATTERN =
  /\b(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(?:com|net|org|io|co|ly|me|app|xyz)\b/gi;

export function countLinks(text: string): number {
  return text.match(URL_PATTERN)?.length ?? 0;
}

const EMAIL_PATTERN = /[^\s@]+@[^\s@]+\.[a-z]{2,}/i;
const PHONE_PATTERN = /(?:\+?\d[\s().-]?){9,}/;

/** Contact details are never allowed in public text (04 §2, 03 §9). */
export function containsContactDetails(text: string): boolean {
  return EMAIL_PATTERN.test(text) || PHONE_PATTERN.test(text);
}
