import { Router } from "express";
import type { CreateDisputeInput, Dispute, DisputeStatus } from "@rld/shared";
import { db } from "../store/db.js";
import {
  DisputeWorkflowError,
  abandonDispute,
  createDispute,
  makeReviewDecision,
  resolveDispute,
  resubmitDispute,
  submitForReview,
  uploadEvidence,
} from "../services/disputeWorkflow.js";

export const disputeRouter = Router();

function findDisputeOr404(id: string, res: import("express").Response): Dispute | undefined {
  const dispute = db.disputes.find((d) => d.id === id);
  if (!dispute) {
    res.status(404).json({ message: "Dispute not found" });
    return undefined;
  }
  return dispute;
}

function handleWorkflowError(err: unknown, res: import("express").Response): boolean {
  if (err instanceof DisputeWorkflowError) {
    res.status(400).json({ message: err.message });
    return true;
  }
  return false;
}

disputeRouter.get("/", (req, res) => {
  const status = req.query.status as DisputeStatus | undefined;
  const data = status
    ? db.disputes.filter((d) => d.status === status)
    : db.disputes;
  res.json([...data].sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1)));
});

disputeRouter.get("/:id", (req, res) => {
  const dispute = findDisputeOr404(req.params.id, res);
  if (!dispute) return;
  res.json(dispute);
});

disputeRouter.post("/", (req, res) => {
  const input = req.body as CreateDisputeInput;
  if (!input?.claim?.contentId || !input.claim.territory || !input.claim.reason) {
    res.status(400).json({ message: "claim.contentId, territory and reason are required" });
    return;
  }
  const dispute = createDispute(input);
  db.disputes.unshift(dispute);
  res.status(201).json(dispute);
});

disputeRouter.post("/:id/evidence", (req, res) => {
  const dispute = findDisputeOr404(req.params.id, res);
  if (!dispute) return;
  const { fileName, fileType, fileSizeBytes, description } = req.body ?? {};
  if (!fileName || !fileType || typeof fileSizeBytes !== "number") {
    res.status(400).json({ message: "fileName, fileType and fileSizeBytes are required" });
    return;
  }
  try {
    res.json(uploadEvidence(dispute, { fileName, fileType, fileSizeBytes, description }));
  } catch (err) {
    if (!handleWorkflowError(err, res)) throw err;
  }
});

disputeRouter.post("/:id/submit-for-review", (req, res) => {
  const dispute = findDisputeOr404(req.params.id, res);
  if (!dispute) return;
  try {
    res.json(submitForReview(dispute));
  } catch (err) {
    if (!handleWorkflowError(err, res)) throw err;
  }
});

disputeRouter.post("/:id/review-decision", (req, res) => {
  const dispute = findDisputeOr404(req.params.id, res);
  if (!dispute) return;
  const { decision, reviewNotes, reviewerId } = req.body ?? {};
  if (!decision) {
    res.status(400).json({ message: "decision is required" });
    return;
  }
  try {
    res.json(makeReviewDecision(dispute, decision, reviewNotes, reviewerId));
  } catch (err) {
    if (!handleWorkflowError(err, res)) throw err;
  }
});

disputeRouter.post("/:id/resolve", (req, res) => {
  const dispute = findDisputeOr404(req.params.id, res);
  if (!dispute) return;
  const { outcome, resolutionNotes, resolvedBy } = req.body ?? {};
  if (!outcome) {
    res.status(400).json({ message: "outcome is required" });
    return;
  }
  try {
    res.json(resolveDispute(dispute, outcome, resolutionNotes, resolvedBy));
  } catch (err) {
    if (!handleWorkflowError(err, res)) throw err;
  }
});

disputeRouter.post("/:id/abandon", (req, res) => {
  const dispute = findDisputeOr404(req.params.id, res);
  if (!dispute) return;
  try {
    res.json(abandonDispute(dispute, req.body?.actor));
  } catch (err) {
    if (!handleWorkflowError(err, res)) throw err;
  }
});

disputeRouter.post("/:id/resubmit", (req, res) => {
  const dispute = findDisputeOr404(req.params.id, res);
  if (!dispute) return;
  try {
    res.json(resubmitDispute(dispute, req.body?.actor));
  } catch (err) {
    if (!handleWorkflowError(err, res)) throw err;
  }
});
