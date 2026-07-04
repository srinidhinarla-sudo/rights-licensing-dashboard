import type { AnalyticsSummary } from "@rld/shared";
import { httpClient } from "./httpClient";

export const analyticsApi = {
  getSummary: () => httpClient.get<AnalyticsSummary>("/analytics/summary"),
};
