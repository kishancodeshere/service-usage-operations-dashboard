import { Router } from "express";
import { getPipelineResult } from "../data/loadData.js";
import { computeSummary, computeServiceRollups, computeTrends, type AggregateOptions } from "../data/aggregate.js";
import { computeAlerts } from "../data/alerts.js";

const router = Router();

function parseOptions(query: any): AggregateOptions {
  const services = typeof query.services === "string" && query.services.length > 0 ? query.services.split(",") : undefined;
  return {
    excludeOutliers: query.excludeOutliers === "true",
    from: typeof query.from === "string" ? query.from : undefined,
    to: typeof query.to === "string" ? query.to : undefined,
    services,
  };
}

router.get("/usage", (req, res) => {
  const { cleaned } = getPipelineResult();
  const { date, service, region } = req.query;
  let result = cleaned;
  if (typeof date === "string") result = result.filter((r) => r.date === date);
  if (typeof service === "string") result = result.filter((r) => r.normalizedService === service.toLowerCase());
  if (typeof region === "string") result = result.filter((r) => r.region === region);
  res.json({ count: result.length, records: result });
});

router.get("/usage/summary", (req, res) => {
  const { cleaned } = getPipelineResult();
  const opts = parseOptions(req.query);
  const withOutliers = computeSummary(cleaned, { ...opts, excludeOutliers: false });
  const withoutOutliers = computeSummary(cleaned, { ...opts, excludeOutliers: true });
  res.json({
    requested: opts.excludeOutliers ? withoutOutliers : withOutliers,
    includingOutliers: withOutliers,
    excludingOutliers: withoutOutliers,
  });
});

router.get("/usage/services", (req, res) => {
  const { cleaned } = getPipelineResult();
  const opts = parseOptions(req.query);
  res.json({ services: computeServiceRollups(cleaned, opts) });
});

router.get("/usage/trends", (req, res) => {
  const { cleaned } = getPipelineResult();
  const opts = parseOptions(req.query);
  res.json({ trends: computeTrends(cleaned, opts) });
});

router.get("/usage/alerts", (_req, res) => {
  const { cleaned } = getPipelineResult();
  res.json({ alerts: computeAlerts(cleaned) });
});

router.get("/usage/quality", (_req, res) => {
  const { report } = getPipelineResult();
  res.json(report);
});

export default router;
