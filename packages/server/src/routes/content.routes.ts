import { Router } from "express";
import type {
  ContentItem,
  ContentQueryParams,
  ContentSortField,
  ContentType,
  LicensingStatus,
  PaginatedResponse,
  SortDirection,
  TerritoryCode,
} from "@rld/shared";
import { db } from "../store/db.js";

export const contentRouter = Router();

const SORTABLE_FIELDS: readonly ContentSortField[] = [
  "title",
  "artist",
  "contentType",
  "releaseDate",
  "updatedAt",
];

function matchesFilters(item: ContentItem, query: ContentQueryParams): boolean {
  if (query.contentType && item.contentType !== query.contentType) {
    return false;
  }
  if (query.search) {
    const needle = query.search.toLowerCase();
    const haystack = `${item.title} ${item.artist}`.toLowerCase();
    if (!haystack.includes(needle)) return false;
  }
  if (query.territory && query.status) {
    const license = item.territories.find(
      (t) => t.territory === query.territory,
    );
    if (!license || license.status !== query.status) return false;
  } else if (query.status) {
    if (!item.territories.some((t) => t.status === query.status)) {
      return false;
    }
  }
  return true;
}

function compareItems(
  a: ContentItem,
  b: ContentItem,
  sortBy: ContentSortField,
): number {
  switch (sortBy) {
    case "title":
      return a.title.localeCompare(b.title);
    case "artist":
      return a.artist.localeCompare(b.artist);
    case "contentType":
      return a.contentType.localeCompare(b.contentType);
    case "releaseDate":
      return a.releaseDate.localeCompare(b.releaseDate);
    case "updatedAt":
      return a.updatedAt.localeCompare(b.updatedAt);
    default:
      return 0;
  }
}

contentRouter.get("/", (req, res) => {
  const query: ContentQueryParams = {
    page: req.query.page ? Number(req.query.page) : 1,
    pageSize: req.query.pageSize ? Number(req.query.pageSize) : 20,
    sortBy: SORTABLE_FIELDS.includes(req.query.sortBy as ContentSortField)
      ? (req.query.sortBy as ContentSortField)
      : "updatedAt",
    sortDir: req.query.sortDir === "asc" ? "asc" : "desc",
    status: req.query.status as LicensingStatus | undefined,
    territory: req.query.territory as TerritoryCode | undefined,
    contentType: req.query.contentType as ContentType | undefined,
    search: (req.query.search as string | undefined)?.trim(),
  };

  if (req.query.simulateError === "true") {
    res.status(500).json({ message: "Simulated content service failure" });
    return;
  }

  const filtered = db.content.filter((item) => matchesFilters(item, query));

  const sortDir: SortDirection = query.sortDir ?? "desc";
  const sortBy = query.sortBy ?? "updatedAt";
  filtered.sort((a, b) => {
    const cmp = compareItems(a, b, sortBy);
    return sortDir === "asc" ? cmp : -cmp;
  });

  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, query.pageSize ?? 20));
  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const start = (page - 1) * pageSize;
  const data = filtered.slice(start, start + pageSize);

  const response: PaginatedResponse<ContentItem> = {
    data,
    page,
    pageSize,
    totalItems,
    totalPages,
  };
  res.json(response);
});

contentRouter.get("/:id", (req, res) => {
  const item = db.content.find((c) => c.id === req.params.id);
  if (!item) {
    res.status(404).json({ message: "Content item not found" });
    return;
  }
  res.json(item);
});
