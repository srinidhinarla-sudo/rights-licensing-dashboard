import type { TerritoryCode } from "./territory";
import type { LicensingStatus } from "./licensing";
import type { ContentType } from "./content";

export type StatusBreakdownByTerritory = {
  territory: TerritoryCode;
} & Record<LicensingStatus, number>;

export interface DisputeVolumePoint {
  /** ISO date (YYYY-MM-DD), one point per day. */
  date: string;
  count: number;
}

export interface ContentTypeDistribution {
  contentType: ContentType;
  count: number;
}

export interface AnalyticsSummary {
  statusByTerritory: StatusBreakdownByTerritory[];
  disputeVolume: DisputeVolumePoint[];
  contentTypeDistribution: ContentTypeDistribution[];
}
