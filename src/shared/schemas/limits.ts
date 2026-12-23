/** Content limits (Q7 defaults). Shared by forms (live guidance) and server validation. */
export const LIMITS = {
  momentBody: { min: 200, max: 2000 },
  momentTitle: { max: 80 },
  responseBody: { min: 2, max: 500 },
  reportNote: { max: 500 },
} as const;

/** Per hashed requester, per rolling day (CP22). */
export const RATE_LIMITS = {
  moment: { limit: 3, windowSeconds: 86_400 },
  response: { limit: 10, windowSeconds: 86_400 },
  report: { limit: 20, windowSeconds: 86_400 },
  receiptLookup: { limit: 30, windowSeconds: 3_600 },
} as const;
