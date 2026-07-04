import { Router } from "express";
import type {
  AnalyticsSummary,
  ContentTypeDistribution,
  DisputeVolumePoint,
  StatusBreakdownByTerritory,
} from "@rld/shared";
import { CONTENT_TYPES, TERRITORIES, LICENSING_STATUSES } from "@rld/shared";
import { db } from "../store/db.js";

export const analyticsRouter = Router();

const DISPUTE_VOLUME_WINDOW_DAYS = 60;

function buildStatusByTerritory(): StatusBreakdownByTerritory[] {
  return TERRITORIES.map((territory) => {
    const row = { territory: territory.code } as StatusBreakdownByTerritory;
    for (const status of LICENSING_STATUSES) {
      row[status] = 0;
    }
    for (const item of db.content) {
      const license = item.territories.find((t) => t.territory === territory.code);
      if (license) row[license.status] += 1;
    }
    return row;
  });
}

function buildDisputeVolume(): DisputeVolumePoint[] {
  const counts = new Map<string, number>();
  for (const dispute of db.disputes) {
    const date = dispute.createdAt.slice(0, 10);
    counts.set(date, (counts.get(date) ?? 0) + 1);
  }

  const points: DisputeVolumePoint[] = [];
  const today = new Date();
  for (let i = DISPUTE_VOLUME_WINDOW_DAYS - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    points.push({ date: key, count: counts.get(key) ?? 0 });
  }
  return points;
}

function buildContentTypeDistribution(): ContentTypeDistribution[] {
  return CONTENT_TYPES.map((contentType) => ({
    contentType,
    count: db.content.filter((item) => item.contentType === contentType).length,
  }));
}

analyticsRouter.get("/summary", (_req, res) => {
  const summary: AnalyticsSummary = {
    statusByTerritory: buildStatusByTerritory(),
    disputeVolume: buildDisputeVolume(),
    contentTypeDistribution: buildContentTypeDistribution(),
  };
  res.json(summary);
});
