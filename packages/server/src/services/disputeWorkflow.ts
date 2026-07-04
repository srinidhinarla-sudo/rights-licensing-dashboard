import type {
  CreateDisputeInput,
  Dispute,
  DisputeEvidence,
  ResolutionOutcome,
  ReviewDecision,
} from "@rld/shared";

export class DisputeWorkflowError extends Error {}

const DEFAULT_ACTOR = "demo-rightsholder@platform.internal";
const REVIEWER_ACTOR = "rights-ops@platform.internal";

function touch(dispute: Dispute): void {
  dispute.updatedAt = new Date().toISOString();
}

function appendHistory(
  dispute: Dispute,
  actor: string,
  note: string,
): void {
  dispute.history.push({
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    stage: dispute.currentStage,
    status: dispute.status,
    actor,
    note,
  });
}

/**
 * Creates a dispute already in the "submitted" state — POSTing a claim is
 * itself the submit-claim action, matching the client's Submit Claim step.
 */
export function createDispute(input: CreateDisputeInput): Dispute {
  const now = new Date().toISOString();
  const dispute: Dispute = {
    id: crypto.randomUUID(),
    status: "submitted",
    currentStage: "submit_claim",
    claim: { ...input.claim, submittedAt: now },
    evidence: [],
    review: { decision: "pending" },
    resolution: {},
    history: [],
    createdAt: now,
    updatedAt: now,
  };
  appendHistory(dispute, DEFAULT_ACTOR, "Claim submitted");
  return dispute;
}

function assertNotTerminal(dispute: Dispute): void {
  if (dispute.status === "abandoned" || dispute.status === "resolved") {
    throw new DisputeWorkflowError(
      `Cannot modify a dispute that is already ${dispute.status}`,
    );
  }
}

export function uploadEvidence(
  dispute: Dispute,
  evidence: Omit<DisputeEvidence, "id" | "uploadedAt">,
): Dispute {
  assertNotTerminal(dispute);
  if (dispute.currentStage === "resolution") {
    throw new DisputeWorkflowError(
      "Cannot add evidence after a dispute has moved to resolution",
    );
  }
  dispute.evidence.push({
    ...evidence,
    id: crypto.randomUUID(),
    uploadedAt: new Date().toISOString(),
  });
  dispute.currentStage = "evidence_upload";
  appendHistory(dispute, DEFAULT_ACTOR, `Evidence uploaded: ${evidence.fileName}`);
  touch(dispute);
  return dispute;
}

export function submitForReview(dispute: Dispute): Dispute {
  assertNotTerminal(dispute);
  if (dispute.evidence.length === 0) {
    throw new DisputeWorkflowError(
      "At least one piece of evidence is required before submitting for review",
    );
  }
  dispute.currentStage = "review_status";
  dispute.status = "under_review";
  dispute.review.decision = "pending";
  appendHistory(dispute, DEFAULT_ACTOR, "Submitted for review");
  touch(dispute);
  return dispute;
}

export function makeReviewDecision(
  dispute: Dispute,
  decision: ReviewDecision,
  reviewNotes: string | undefined,
  reviewerId = REVIEWER_ACTOR,
): Dispute {
  assertNotTerminal(dispute);
  if (dispute.currentStage !== "review_status") {
    throw new DisputeWorkflowError(
      "A review decision requires the dispute to be in the review_status stage",
    );
  }
  dispute.review = {
    decision,
    reviewNotes,
    reviewerId,
    reviewedAt: new Date().toISOString(),
  };

  if (decision === "needs_more_evidence") {
    dispute.currentStage = "evidence_upload";
    dispute.status = "submitted";
    appendHistory(
      dispute,
      reviewerId,
      reviewNotes ?? "Reviewer requested additional evidence",
    );
  } else {
    appendHistory(dispute, reviewerId, `Review decision: ${decision}`);
  }
  touch(dispute);
  return dispute;
}

export function resolveDispute(
  dispute: Dispute,
  outcome: ResolutionOutcome,
  resolutionNotes: string | undefined,
  resolvedBy = REVIEWER_ACTOR,
): Dispute {
  assertNotTerminal(dispute);
  if (
    dispute.currentStage !== "review_status" ||
    dispute.review.decision === "pending" ||
    dispute.review.decision === "needs_more_evidence"
  ) {
    throw new DisputeWorkflowError(
      "A dispute can only be resolved after a review decision of 'upheld' or 'denied'",
    );
  }
  dispute.currentStage = "resolution";
  dispute.status = "resolved";
  dispute.resolution = {
    outcome,
    resolutionNotes,
    resolvedBy,
    resolvedAt: new Date().toISOString(),
  };
  appendHistory(dispute, resolvedBy, `Resolved: ${outcome}`);
  touch(dispute);
  return dispute;
}

export function abandonDispute(dispute: Dispute, actor = DEFAULT_ACTOR): Dispute {
  if (dispute.status === "resolved") {
    throw new DisputeWorkflowError("Cannot abandon a resolved dispute");
  }
  dispute.status = "abandoned";
  appendHistory(dispute, actor, "Dispute abandoned by claimant");
  touch(dispute);
  return dispute;
}

export function resubmitDispute(dispute: Dispute, actor = DEFAULT_ACTOR): Dispute {
  if (dispute.status !== "abandoned") {
    throw new DisputeWorkflowError("Only an abandoned dispute can be resubmitted");
  }
  dispute.status = "submitted";
  dispute.currentStage = "submit_claim";
  dispute.evidence = [];
  dispute.review = { decision: "pending" };
  dispute.resolution = {};
  appendHistory(dispute, actor, "Dispute resubmitted");
  touch(dispute);
  return dispute;
}
