import type { ContentItem, Dispute, ScanResult } from "@rld/shared";
import { generateContentCatalog } from "../data/generateContent.js";
import { generateDisputesForContent } from "../data/generateDisputes.js";
import { generateScanResults } from "../data/generateScanResults.js";
import { createRng } from "../data/rng.js";

// Fixed seed: every server restart produces byte-identical mock data, which
// keeps manual testing and Playwright assertions ("row 12 is Disputed in DE")
// stable instead of shifting on every reload.
const SEED = 42;
const CONTENT_COUNT = 130;
const SCAN_RESULT_COUNT = 400;

function seedDatabase() {
  const rng = createRng(SEED);
  const content = generateContentCatalog(rng, CONTENT_COUNT);
  const disputes = generateDisputesForContent(rng, content);
  const scanResults = generateScanResults(rng, content, SCAN_RESULT_COUNT);
  return { content, disputes, scanResults };
}

/**
 * Process-lifetime in-memory store. A real backend would be Postgres/etc;
 * routes only ever import from here (never from the generators directly),
 * so swapping the persistence layer later touches one file.
 */
export const db: {
  content: ContentItem[];
  disputes: Dispute[];
  scanResults: ScanResult[];
} = seedDatabase();
