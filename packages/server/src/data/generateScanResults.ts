import type { ContentItem, ScanResult, ScanResultStatus } from "@rld/shared";
import { TERRITORY_CODES } from "@rld/shared";
import { PLATFORM_NAMES } from "./namePools.js";
import { daysAgoIso, pick, pickWeighted, type Rng } from "./rng.js";

const CONFIDENCE_WEIGHTS = { low: 30, medium: 45, high: 25 } as const;
const STATUS_WEIGHTS: Record<ScanResultStatus, number> = {
  new: 55,
  reviewed: 30,
  flagged: 15,
};

export function generateScanResults(
  rng: Rng,
  content: ContentItem[],
  count: number,
): ScanResult[] {
  const results: ScanResult[] = [];

  for (let i = 0; i < count; i++) {
    const matched = pick(rng, content);
    const platform = pick(rng, PLATFORM_NAMES);
    const detectedAt = daysAgoIso(rng, 45);
    results.push({
      id: crypto.randomUUID(),
      contentId: matched.id,
      matchedPlatform: platform,
      matchedUrl: `https://${platform.toLowerCase()}.example/watch/${crypto.randomUUID().slice(0, 8)}`,
      confidence: pickWeighted(rng, CONFIDENCE_WEIGHTS),
      territory: pick(rng, TERRITORY_CODES),
      detectedAt,
      status: pickWeighted(rng, STATUS_WEIGHTS),
    });
  }

  // Newest first, matching how a scanning feed would surface fresh matches.
  return results.sort((a, b) => (a.detectedAt < b.detectedAt ? 1 : -1));
}
