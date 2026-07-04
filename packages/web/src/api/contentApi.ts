import type { ContentItem, ContentQueryParams, PaginatedResponse } from "@rld/shared";
import { httpClient } from "./httpClient";

export const contentApi = {
  list: (params?: ContentQueryParams) =>
    httpClient.get<PaginatedResponse<ContentItem>>("/content", params),
  getById: (id: string) => httpClient.get<ContentItem>(`/content/${id}`),
};
