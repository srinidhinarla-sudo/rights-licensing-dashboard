import type { TerritoryCode } from "./territory";

/**
 * The four states a piece of content can be in for a given territory.
 * "disputed" is distinct from "blocked" — a dispute is an active workflow
 * (see dispute.ts) that has not yet resolved to a final licensed/blocked state.
 */
export type LicensingStatus = "licensed" | "blocked" | "pending" | "disputed";

export const LICENSING_STATUSES: readonly LicensingStatus[] = [
  "licensed",
  "blocked",
  "pending",
  "disputed",
];

export interface TerritoryLicense {
  territory: TerritoryCode;
  status: LicensingStatus;
  /** ISO timestamp of the last status change for this territory. */
  updatedAt: string;
  /** Optional human-readable context, e.g. "Pending publisher confirmation". */
  note?: string;
}
