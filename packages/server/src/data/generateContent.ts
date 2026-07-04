import type {
  ContentItem,
  ContentType,
  LicensingStatus,
  RightsHolder,
  RightsHolderType,
  TerritoryLicense,
} from "@rld/shared";
import { CONTENT_TYPES, TERRITORY_CODES } from "@rld/shared";
import {
  ARTIST_FIRST,
  ARTIST_SECOND,
  LABEL_NAMES,
  PUBLISHER_NAMES,
  TITLE_WORDS,
} from "./namePools.js";
import { daysAgoIso, pick, pickWeighted, randomInt, type Rng } from "./rng.js";

const CONTENT_TYPE_WEIGHTS: Record<ContentType, number> = {
  song: 55,
  album: 20,
  video: 15,
  composition: 10,
};

// Weighted per territory, independently, across 6 territories per item —
// so keep "disputed" low here even though the *item-level* chance of at
// least one disputed territory compounds to roughly 1-(1-p)^6.
// At p=0.03 that's ~17% of the catalog having an active dispute, which
// reads as "the interesting minority" rather than "half the catalog."
const STATUS_WEIGHTS: Record<LicensingStatus, number> = {
  licensed: 70,
  pending: 15,
  blocked: 12,
  disputed: 3,
};

function buildRightsHolders(rng: Rng): RightsHolder[] {
  const holders: RightsHolder[] = [];
  for (const name of LABEL_NAMES) {
    holders.push({ id: crypto.randomUUID(), name, type: "label" });
  }
  for (const name of PUBLISHER_NAMES) {
    holders.push({ id: crypto.randomUUID(), name, type: "publisher" });
  }
  for (const artist of ARTIST_FIRST.slice(0, 8)) {
    holders.push({
      id: crypto.randomUUID(),
      name: `${artist} (self-released)`,
      type: "artist" satisfies RightsHolderType,
    });
  }
  return holders;
}

function buildArtistName(rng: Rng): string {
  return `${pick(rng, ARTIST_FIRST)} ${pick(rng, ARTIST_SECOND)}`;
}

function buildTerritories(rng: Rng): TerritoryLicense[] {
  return TERRITORY_CODES.map((territory) => {
    const status = pickWeighted(rng, STATUS_WEIGHTS);
    const license: TerritoryLicense = {
      territory,
      status,
      updatedAt: daysAgoIso(rng, 120),
    };
    if (status === "pending") {
      license.note = "Awaiting rightsholder confirmation";
    } else if (status === "blocked") {
      license.note = "Blocked pending territory-specific agreement";
    }
    return license;
  });
}

export function generateContentCatalog(
  rng: Rng,
  count: number,
): ContentItem[] {
  const rightsHolders = buildRightsHolders(rng);
  const items: ContentItem[] = [];

  for (let i = 0; i < count; i++) {
    const contentType = pickWeighted(rng, CONTENT_TYPE_WEIGHTS);
    const createdAt = daysAgoIso(rng, 365);
    const item: ContentItem = {
      id: crypto.randomUUID(),
      title: `${pick(rng, TITLE_WORDS)}${randomInt(rng, 0, 4) === 0 ? " (Remix)" : ""}`,
      artist: buildArtistName(rng),
      contentType,
      rightsHolder: pick(rng, rightsHolders),
      releaseDate: createdAt,
      territories: buildTerritories(rng),
      createdAt,
      updatedAt: daysAgoIso(rng, 30),
    };
    if (contentType !== "composition") {
      item.isrc = `US${randomInt(rng, 100, 999)}${randomInt(rng, 10, 99)}${randomInt(rng, 10000, 99999)}`;
    }
    items.push(item);
  }

  return items;
}
