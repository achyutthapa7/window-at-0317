import "server-only";
import { createHash, createHmac, randomBytes } from "node:crypto";
import { serverEnv } from "@/server/env";

/**
 * Requester identity for abuse prevention WITHOUT storing IPs: HMAC of the IP with
 * a key derived from the secret and the current UTC month. The key rotates monthly,
 * so hashes cannot be linked across months (architecture §5.3).
 */
export function requesterHash(ip: string, at: Date = new Date()): string {
  const month = at.toISOString().slice(0, 7);
  const monthKey = createHmac("sha256", serverEnv().ABUSE_HASH_SECRET).update(month).digest();
  return createHmac("sha256", monthKey).update(ip).digest("base64url");
}

const RECEIPT_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I

/** 16 characters ≈ 80 bits of entropy, shown once as XXXX-XXXX-XXXX-XXXX. */
export function newReceiptCode(): { code: string; display: string } {
  const bytes = randomBytes(16);
  const code = Array.from(bytes, (b) => RECEIPT_ALPHABET[b % 32]).join("");
  return { code, display: code.match(/.{4}/g)!.join("-") };
}

/** Only this hash is stored; the code itself is never persisted. */
export function hashReceiptCode(normalizedCode: string): string {
  return createHash("sha256").update(`receipt:${normalizedCode}`).digest("hex");
}
