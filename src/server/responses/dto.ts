/**
 * Public shape of an approved response. Built ONLY by `toPublicResponse` (allow-list).
 * No author, hash, status or counts (03 §8: no avatars, no popularity).
 * `id` is a random UUID: an opaque handle so a visitor can report it (CP25).
 */
export type PublicResponse = { id: string; body: string };

export type ResponsePage = { responses: PublicResponse[]; hasMore: boolean };

export function toPublicResponse(row: { id: string; body: string }): PublicResponse {
  return { id: row.id, body: row.body };
}
