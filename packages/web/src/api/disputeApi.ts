import type {
  CreateDisputeInput,
  Dispute,
  DisputeStatus,
  ResolutionOutcome,
  ReviewDecision,
} from "@rld/shared";
import { httpClient } from "./httpClient";

export const disputeApi = {
  list: (status?: DisputeStatus) =>
    httpClient.get<Dispute[]>("/disputes", status ? { status } : undefined),
  getById: (id: string) => httpClient.get<Dispute>(`/disputes/${id}`),
  create: (input: CreateDisputeInput) => httpClient.post<Dispute>("/disputes", input),
  uploadEvidence: (
    id: string,
    evidence: { fileName: string; fileType: string; fileSizeBytes: number; description?: string },
  ) => httpClient.post<Dispute>(`/disputes/${id}/evidence`, evidence),
  submitForReview: (id: string) =>
    httpClient.post<Dispute>(`/disputes/${id}/submit-for-review`),
  makeReviewDecision: (
    id: string,
    decision: ReviewDecision,
    reviewNotes?: string,
  ) => httpClient.post<Dispute>(`/disputes/${id}/review-decision`, { decision, reviewNotes }),
  resolve: (id: string, outcome: ResolutionOutcome, resolutionNotes?: string) =>
    httpClient.post<Dispute>(`/disputes/${id}/resolve`, { outcome, resolutionNotes }),
  abandon: (id: string) => httpClient.post<Dispute>(`/disputes/${id}/abandon`),
  resubmit: (id: string) => httpClient.post<Dispute>(`/disputes/${id}/resubmit`),
};
