import type { TerritoryCode } from "./territory";

/**
 * The four stages of the dispute workflow, in order. Shared as a single
 * source of truth so the client's step indicator and the server's
 * transition validation can never disagree about what "next" means.
 */
export type DisputeStage =
  | "submit_claim"
  | "evidence_upload"
  | "review_status"
  | "resolution";

export const DISPUTE_STAGE_ORDER: readonly DisputeStage[] = [
  "submit_claim",
  "evidence_upload",
  "review_status",
  "resolution",
];

/**
 * Overall lifecycle status of a dispute. Distinct from `currentStage`:
 * a dispute can be "abandoned" or "resolved" from any stage, so status
 * is not simply derived from stage position.
 */
export type DisputeStatus =
  | "draft"
  | "submitted"
  | "under_review"
  | "resolved"
  | "abandoned"
  | "rejected";

export type DisputeReason =
  | "unauthorized_use"
  | "incorrect_metadata"
  | "territory_mismatch"
  | "ownership_conflict"
  | "other";

export const DISPUTE_REASONS: readonly DisputeReason[] = [
  "unauthorized_use",
  "incorrect_metadata",
  "territory_mismatch",
  "ownership_conflict",
  "other",
];

export interface DisputeClaim {
  contentId: string;
  territory: TerritoryCode;
  reason: DisputeReason;
  description: string;
  claimedBy: string;
  submittedAt?: string;
}

export interface DisputeEvidence {
  id: string;
  fileName: string;
  fileType: string;
  fileSizeBytes: number;
  uploadedAt: string;
  description?: string;
}

export type ReviewDecision =
  | "pending"
  | "upheld"
  | "denied"
  | "needs_more_evidence";

export interface DisputeReview {
  reviewerId?: string;
  reviewNotes?: string;
  reviewedAt?: string;
  decision: ReviewDecision;
}

export type ResolutionOutcome =
  | "content_removed"
  | "license_granted"
  | "claim_withdrawn"
  | "no_action";

export interface DisputeResolution {
  outcome?: ResolutionOutcome;
  resolutionNotes?: string;
  resolvedAt?: string;
  resolvedBy?: string;
}

export interface DisputeHistoryEntry {
  id: string;
  timestamp: string;
  stage: DisputeStage;
  status: DisputeStatus;
  actor: string;
  note?: string;
}

export interface Dispute {
  id: string;
  status: DisputeStatus;
  currentStage: DisputeStage;
  claim: DisputeClaim;
  evidence: DisputeEvidence[];
  review: DisputeReview;
  resolution: DisputeResolution;
  history: DisputeHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

/** Payload shape for creating a dispute — server assigns id/status/history. */
export interface CreateDisputeInput {
  claim: Omit<DisputeClaim, "submittedAt">;
}
