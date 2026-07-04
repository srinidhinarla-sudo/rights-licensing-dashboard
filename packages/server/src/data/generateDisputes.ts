import type {
  ContentItem,
  Dispute,
  DisputeHistoryEntry,
  DisputeStage,
  DisputeStatus,
  ReviewDecision,
} from "@rld/shared";
import { DISPUTE_REASONS } from "@rld/shared";
import { daysAgoIso, pick, pickWeighted, type Rng } from "./rng.js";

interface DisputeScenario {
  stage: DisputeStage;
  status: DisputeStatus;
  reviewDecision: ReviewDecision;
}

// Weighted mix of "where in the funnel" each seeded dispute sits, so the
// dashboard opens with a realistic spread rather than 20 identical drafts.
const SCENARIOS: { weight: number; scenario: DisputeScenario }[] = [
  { weight: 15, scenario: { stage: "submit_claim", status: "draft", reviewDecision: "pending" } },
  { weight: 15, scenario: { stage: "evidence_upload", status: "submitted", reviewDecision: "pending" } },
  { weight: 20, scenario: { stage: "review_status", status: "under_review", reviewDecision: "pending" } },
  { weight: 10, scenario: { stage: "review_status", status: "under_review", reviewDecision: "needs_more_evidence" } },
  { weight: 20, scenario: { stage: "resolution", status: "resolved", reviewDecision: "upheld" } },
  { weight: 10, scenario: { stage: "resolution", status: "resolved", reviewDecision: "denied" } },
  { weight: 10, scenario: { stage: "evidence_upload", status: "abandoned", reviewDecision: "pending" } },
];

function pickScenario(rng: Rng): DisputeScenario {
  const weights: Record<string, number> = {};
  SCENARIOS.forEach((s, i) => (weights[String(i)] = s.weight));
  const key = pickWeighted(rng, weights);
  const found = SCENARIOS[Number(key)];
  if (!found) throw new Error("unreachable");
  return found.scenario;
}

function buildHistory(
  rng: Rng,
  scenario: DisputeScenario,
  createdAt: string,
  claimant: string,
): DisputeHistoryEntry[] {
  const history: DisputeHistoryEntry[] = [
    {
      id: crypto.randomUUID(),
      timestamp: createdAt,
      stage: "submit_claim",
      status: "draft",
      actor: claimant,
      note: "Claim drafted",
    },
  ];

  if (scenario.stage !== "submit_claim") {
    history.push({
      id: crypto.randomUUID(),
      timestamp: createdAt,
      stage: "submit_claim",
      status: "submitted",
      actor: claimant,
      note: "Claim submitted for review",
    });
  }
  if (
    scenario.stage === "review_status" ||
    scenario.stage === "resolution" ||
    scenario.status === "abandoned"
  ) {
    history.push({
      id: crypto.randomUUID(),
      timestamp: createdAt,
      stage: "evidence_upload",
      status: scenario.status === "abandoned" ? "abandoned" : "submitted",
      actor: claimant,
      note:
        scenario.status === "abandoned"
          ? "Claimant abandoned the dispute before evidence review"
          : "Supporting evidence uploaded",
    });
  }
  if (scenario.stage === "review_status" || scenario.stage === "resolution") {
    history.push({
      id: crypto.randomUUID(),
      timestamp: createdAt,
      stage: "review_status",
      status: "under_review",
      actor: "rights-ops@platform.internal",
      note: "Assigned to rights operations review queue",
    });
  }
  if (scenario.stage === "resolution") {
    history.push({
      id: crypto.randomUUID(),
      timestamp: createdAt,
      stage: "resolution",
      status: "resolved",
      actor: "rights-ops@platform.internal",
      note: `Resolved: ${scenario.reviewDecision}`,
    });
  }

  return history;
}

export function generateDisputesForContent(
  rng: Rng,
  content: ContentItem[],
): Dispute[] {
  const disputes: Dispute[] = [];

  for (const item of content) {
    const disputedLicense = item.territories.find(
      (t) => t.status === "disputed",
    );
    if (!disputedLicense) continue;

    const scenario = pickScenario(rng);
    const createdAt = daysAgoIso(rng, 90);
    const claimant = item.rightsHolder.name;

    const dispute: Dispute = {
      id: crypto.randomUUID(),
      status: scenario.status,
      currentStage: scenario.stage,
      claim: {
        contentId: item.id,
        territory: disputedLicense.territory,
        reason: pick(rng, DISPUTE_REASONS),
        description: `${claimant} disputes the current licensing status of "${item.title}" in ${disputedLicense.territory}.`,
        claimedBy: item.rightsHolder.id,
        submittedAt: scenario.stage === "submit_claim" ? undefined : createdAt,
      },
      evidence:
        scenario.stage === "submit_claim"
          ? []
          : [
              {
                id: crypto.randomUUID(),
                fileName: "distribution-agreement.pdf",
                fileType: "application/pdf",
                fileSizeBytes: 240_000 + Math.floor(rng() * 500_000),
                uploadedAt: createdAt,
                description: "Territory distribution agreement excerpt",
              },
            ],
      review: {
        decision: scenario.reviewDecision,
        reviewerId:
          scenario.stage === "review_status" || scenario.stage === "resolution"
            ? "rights-ops@platform.internal"
            : undefined,
        reviewNotes:
          scenario.reviewDecision === "needs_more_evidence"
            ? "Original agreement excerpt is missing a signature page."
            : undefined,
        reviewedAt:
          scenario.stage === "review_status" || scenario.stage === "resolution"
            ? createdAt
            : undefined,
      },
      resolution:
        scenario.stage === "resolution"
          ? {
              outcome:
                scenario.reviewDecision === "upheld"
                  ? "content_removed"
                  : "no_action",
              resolutionNotes:
                scenario.reviewDecision === "upheld"
                  ? "Claim upheld; content access restricted in territory."
                  : "Claim denied; existing license status stands.",
              resolvedAt: createdAt,
              resolvedBy: "rights-ops@platform.internal",
            }
          : {},
      history: buildHistory(rng, scenario, createdAt, claimant),
      createdAt,
      updatedAt: createdAt,
    };

    disputes.push(dispute);
  }

  return disputes;
}
