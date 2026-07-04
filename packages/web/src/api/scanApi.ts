import type { ScanFeedResponse, ScanResult } from "@rld/shared";
import { httpClient } from "./httpClient";

export const scanApi = {
  list: (cursor: string | null, pageSize = 20) =>
    httpClient.get<ScanFeedResponse<ScanResult>>("/scan-results", {
      cursor: cursor ?? undefined,
      pageSize,
    }),
};
