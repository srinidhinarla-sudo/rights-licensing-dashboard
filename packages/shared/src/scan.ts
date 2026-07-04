import type { TerritoryCode } from "./territory";

export type ScanMatchConfidence = "low" | "medium" | "high";

export type ScanResultStatus = "new" | "reviewed" | "flagged";

/**
 * A simulated content-ID match from scanning external platforms
 * (the "scan results" feed). Independent of ContentItem/Dispute —
 * a scan result can be promoted into a Dispute claim by the user,
 * but not every scan result becomes one.
 */
export interface ScanResult {
  id: string;
  contentId: string;
  matchedPlatform: string;
  matchedUrl: string;
  confidence: ScanMatchConfidence;
  territory: TerritoryCode;
  detectedAt: string;
  status: ScanResultStatus;
}
