import type { TerritoryCode } from "./territory";
import type { LicensingStatus } from "./licensing";
import type { ContentType } from "./content";

/**
 * Envelope every list endpoint returns. The client's table/feed code reads
 * `data` + `totalItems`/`totalPages` and never needs to know how the server
 * computed them — that's what keeps mock vs. real backend an implementation
 * detail behind the API layer.
 */
export interface PaginatedResponse<T> {
  data: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface ApiErrorBody {
  message: string;
  code?: string;
}

export type SortDirection = "asc" | "desc";

export type ContentSortField =
  | "title"
  | "artist"
  | "contentType"
  | "releaseDate"
  | "updatedAt";

export interface ContentQueryParams {
  page?: number;
  pageSize?: number;
  sortBy?: ContentSortField;
  sortDir?: SortDirection;
  /** Filter to rows that have at least one territory matching this status. */
  status?: LicensingStatus;
  territory?: TerritoryCode;
  contentType?: ContentType;
  /** Free-text match against title/artist. */
  search?: string;
}

export interface ScanFeedQueryParams {
  cursor?: string;
  pageSize?: number;
  /** Test hook: forces the mock server to return a 500 for this request. */
  simulateFailure?: boolean;
}

export interface ScanFeedResponse<T> {
  data: T[];
  nextCursor: string | null;
}
