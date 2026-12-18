import type { CleanedRecord } from "./types.js";

export interface AggregateOptions {
  excludeOutliers?: boolean;
  from?: string;
  to?: string;
  services?: string[];
}

/** Records eligible for analytics: duplicates always excluded; outliers excluded only if requested. */
export function filterForAnalytics(records: CleanedRecord[], opts: AggregateOptions = {}): CleanedRecord[] {
  return records.filter((r) => {
    if (r.isDuplicate) return false;
    if (opts.excludeOutliers && r.isOutlier) return false;
    if (opts.from && r.date < opts.from) return false;
    if (opts.to && r.date > opts.to) return false;
    if (opts.services && opts.services.length > 0 && !opts.services.includes(r.normalizedService)) return false;
    return true;
  });
}

export interface Summary {
  totalRequests: number;
  totalErrors: number;
  errorRate: number;
  totalCost: number;
  costExcludedCount: number;
  avgP95Ms: number | null;
  p95MissingCount: number;
  recordCount: number;
  outlierCount: number;
  duplicateCount: number;
}

export function computeSummary(records: CleanedRecord[], opts: AggregateOptions = {}): Summary {
  const analytics = filterForAnalytics(records, opts);

  const totalRequests = analytics.reduce((s, r) => s + r.requests, 0);
  const totalErrors = analytics.reduce((s, r) => s + r.errors, 0);
  const errorRate = totalRequests > 0 ? totalErrors / totalRequests : 0;

  const costRecords = analytics.filter((r) => !r.isInvalidCost);
  const totalCost = costRecords.reduce((s, r) => s + r.cost_usd, 0);

  const p95Records = analytics.filter((r) => !r.p95Missing);
  const avgP95Ms = p95Records.length > 0 ? p95Records.reduce((s, r) => s + (r.p95_ms as number), 0) / p95Records.length : null;

  return {
    totalRequests,
    totalErrors,
    errorRate,
    totalCost,
    costExcludedCount: analytics.length - costRecords.length,
    avgP95Ms,
    p95MissingCount: analytics.length - p95Records.length,
    recordCount: analytics.length,
    outlierCount: analytics.filter((r) => r.isOutlier).length,
    duplicateCount: records.filter((r) => r.isDuplicate).length,
  };
}

export interface ServiceRollup {
  service: string;
  totalRequests: number;
  totalErrors: number;
  errorRate: number;
  totalCost: number;
  avgP95Ms: number | null;
  recordCount: number;
  outlierCount: number;
}

export function computeServiceRollups(records: CleanedRecord[], opts: AggregateOptions = {}): ServiceRollup[] {
  const analytics = filterForAnalytics(records, opts);
  const byService = new Map<string, CleanedRecord[]>();
  for (const r of analytics) {
    const list = byService.get(r.normalizedService) ?? [];
    list.push(r);
    byService.set(r.normalizedService, list);
  }

  return [...byService.entries()]
    .map(([service, recs]) => {
      const totalRequests = recs.reduce((s, r) => s + r.requests, 0);
      const totalErrors = recs.reduce((s, r) => s + r.errors, 0);
      const costRecs = recs.filter((r) => !r.isInvalidCost);
      const p95Recs = recs.filter((r) => !r.p95Missing);
      return {
        service,
        totalRequests,
        totalErrors,
        errorRate: totalRequests > 0 ? totalErrors / totalRequests : 0,
        totalCost: costRecs.reduce((s, r) => s + r.cost_usd, 0),
        avgP95Ms: p95Recs.length > 0 ? p95Recs.reduce((s, r) => s + (r.p95_ms as number), 0) / p95Recs.length : null,
        recordCount: recs.length,
        outlierCount: recs.filter((r) => r.isOutlier).length,
      };
    })
    .sort((a, b) => b.totalRequests - a.totalRequests);
}

export interface TrendPoint {
  date: string;
  service: string;
  requests: number;
  errors: number;
  errorRate: number;
  cost: number;
  p95Ms: number | null;
}

export function computeTrends(records: CleanedRecord[], opts: AggregateOptions = {}): TrendPoint[] {
  const analytics = filterForAnalytics(records, opts);
  const byKey = new Map<string, CleanedRecord[]>();
  for (const r of analytics) {
    const key = `${r.date}|${r.normalizedService}`;
    const list = byKey.get(key) ?? [];
    list.push(r);
    byKey.set(key, list);
  }

  const points: TrendPoint[] = [...byKey.entries()].map(([key, recs]) => {
    const [date, service] = key.split("|");
    const totalRequests = recs.reduce((s, r) => s + r.requests, 0);
    const totalErrors = recs.reduce((s, r) => s + r.errors, 0);
    const costRecs = recs.filter((r) => !r.isInvalidCost);
    const p95Recs = recs.filter((r) => !r.p95Missing);
    return {
      date,
      service,
      requests: totalRequests,
      errors: totalErrors,
      errorRate: totalRequests > 0 ? totalErrors / totalRequests : 0,
      cost: costRecs.reduce((s, r) => s + r.cost_usd, 0),
      p95Ms: p95Recs.length > 0 ? p95Recs.reduce((s, r) => s + (r.p95_ms as number), 0) / p95Recs.length : null,
    };
  });

  return points.sort((a, b) => a.date.localeCompare(b.date) || a.service.localeCompare(b.service));
}
