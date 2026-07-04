/**
 * Territories a rightsholder can license content into. Kept as a closed
 * union (not a free-form string) so both the server's mock data and the
 * client's filter UI stay exhaustive and in sync — adding a territory means
 * updating one list, not hunting for string literals across the codebase.
 */
export type TerritoryCode = "US" | "GB" | "DE" | "JP" | "BR" | "AU";

export interface Territory {
  code: TerritoryCode;
  name: string;
  region: "Americas" | "Europe" | "Asia-Pacific";
}

export const TERRITORIES: readonly Territory[] = [
  { code: "US", name: "United States", region: "Americas" },
  { code: "GB", name: "United Kingdom", region: "Europe" },
  { code: "DE", name: "Germany", region: "Europe" },
  { code: "JP", name: "Japan", region: "Asia-Pacific" },
  { code: "BR", name: "Brazil", region: "Americas" },
  { code: "AU", name: "Australia", region: "Asia-Pacific" },
];

export const TERRITORY_CODES: readonly TerritoryCode[] = TERRITORIES.map(
  (t) => t.code,
);
