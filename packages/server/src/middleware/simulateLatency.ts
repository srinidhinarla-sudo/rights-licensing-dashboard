import type { NextFunction, Request, Response } from "express";

/**
 * Adds realistic network latency to every response so the frontend's
 * loading skeletons are actually exercised in normal dev use, not just
 * in artificial "slow 3G" devtools throttling.
 */
export function simulateLatency(minMs = 150, maxMs = 500) {
  return (_req: Request, _res: Response, next: NextFunction) => {
    const delay = minMs + Math.random() * (maxMs - minMs);
    setTimeout(next, delay);
  };
}
