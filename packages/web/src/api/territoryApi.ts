import type { Territory } from "@rld/shared";
import { httpClient } from "./httpClient";

export const territoryApi = {
  list: () => httpClient.get<Territory[]>("/territories"),
};
