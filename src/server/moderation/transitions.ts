/**
 * Allowed editorial status changes (04 §4). Pure: the service checks every change
 * against these tables before writing, inside the same transaction as the audit row.
 * Contributor-driven changes (withdraw, resubmit) live in moments/submissions.ts.
 */
export type MomentStatus =
  | "pending"
  | "in_review"
  | "changes_requested"
  | "held"
  | "approved"
  | "rejected"
  | "withdrawn"
  | "removed";

export type MomentAction = "review" | "approve" | "reject" | "hold" | "request_changes" | "remove";

const MOMENT_TARGET: Record<MomentAction, MomentStatus> = {
  review: "in_review",
  approve: "approved",
  reject: "rejected",
  hold: "held",
  request_changes: "changes_requested",
  remove: "removed",
};

const MOMENT_FROM: Record<MomentAction, readonly MomentStatus[]> = {
  review: ["pending", "held", "rejected"],
  approve: ["pending", "in_review", "held"],
  reject: ["pending", "in_review", "held", "changes_requested"],
  hold: ["pending", "in_review", "approved"],
  request_changes: ["pending", "in_review", "held"],
  // Remove after publication (or from the approved pool). Terminal.
  remove: ["approved"],
};

export function momentTransition(from: MomentStatus, action: MomentAction): MomentStatus | null {
  return MOMENT_FROM[action].includes(from) ? MOMENT_TARGET[action] : null;
}

export type ResponseStatus = "pending" | "approved" | "rejected" | "removed";
export type ResponseAction = "approve" | "reject" | "remove";

const RESPONSE_FROM: Record<ResponseAction, readonly ResponseStatus[]> = {
  approve: ["pending"],
  reject: ["pending"],
  remove: ["approved"],
};
const RESPONSE_TARGET: Record<ResponseAction, ResponseStatus> = {
  approve: "approved",
  reject: "rejected",
  remove: "removed",
};

export function responseTransition(
  from: ResponseStatus,
  action: ResponseAction,
): ResponseStatus | null {
  return RESPONSE_FROM[action].includes(from) ? RESPONSE_TARGET[action] : null;
}

export type ReportAction = "action" | "dismiss";

export function reportTransition(
  from: "open" | "actioned" | "dismissed",
  action: ReportAction,
): "actioned" | "dismissed" | null {
  if (from !== "open") return null;
  return action === "action" ? "actioned" : "dismissed";
}
