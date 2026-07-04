import type { TerritoryLicense } from "./licensing";

export type ContentType = "song" | "album" | "video" | "composition";

export const CONTENT_TYPES: readonly ContentType[] = [
  "song",
  "album",
  "video",
  "composition",
];

export type RightsHolderType = "label" | "publisher" | "artist";

export interface RightsHolder {
  id: string;
  name: string;
  type: RightsHolderType;
}

export interface ContentItem {
  id: string;
  title: string;
  artist: string;
  contentType: ContentType;
  rightsHolder: RightsHolder;
  /** International Standard Recording Code — omitted for compositions. */
  isrc?: string;
  releaseDate: string;
  /** Per-territory licensing status. Always covers every entry in TERRITORIES. */
  territories: TerritoryLicense[];
  createdAt: string;
  updatedAt: string;
}
