import { Router } from "express";
import type { ScanFeedResponse, ScanResult } from "@rld/shared";
import { db } from "../store/db.js";

export const scanRouter = Router();

// Baseline chance a request fails even without an explicit override, so the
// feed's error state gets exercised during normal incremental-scroll use.
const AMBIENT_FAILURE_RATE = 0.12;

scanRouter.get("/", (req, res) => {
  const simulateFailure = req.query.simulateFailure;
  const forcedFailure = simulateFailure === "true";
  const forcedSuccess = simulateFailure === "false";
  const shouldFail =
    forcedFailure || (!forcedSuccess && Math.random() < AMBIENT_FAILURE_RATE);

  if (shouldFail) {
    res.status(503).json({ message: "Scan provider temporarily unavailable" });
    return;
  }

  const pageSize = Math.min(50, Math.max(1, Number(req.query.pageSize) || 20));
  const cursorIndex = req.query.cursor ? Number(req.query.cursor) : 0;
  const start = Number.isFinite(cursorIndex) && cursorIndex > 0 ? cursorIndex : 0;
  const slice = db.scanResults.slice(start, start + pageSize);
  const nextIndex = start + slice.length;
  const nextCursor = nextIndex < db.scanResults.length ? String(nextIndex) : null;

  const response: ScanFeedResponse<ScanResult> = {
    data: slice,
    nextCursor,
  };
  res.json(response);
});
