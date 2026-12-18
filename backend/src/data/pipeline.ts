import type {
  CleanedRecord,
  CompletenessResult,
  DataQualityReport,
  DuplicateIssue,
  InvalidCostIssue,
  NamingIssue,
  NullP95Issue,
  OrderingIssue,
  OutlierIssue,
  RawRecord,
} from "./types.js";

export function normalizeServiceName(service: string): string {
  return service.trim().toLowerCase();
}

function duplicateKey(r: RawRecord, normalizedService: string): string {
  return [r.date, normalizedService, r.region, r.requests, r.errors, r.p95_ms, r.cost_usd].join("|");
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

/** Inclusive-of-both-ends Tukey IQR fences, computed per normalized service over `requests`. */
function iqrBounds(values: number[]): { lower: number; upper: number } {
  if (values.length < 4) return { lower: -Infinity, upper: Infinity };
  const sorted = [...values].sort((a, b) => a - b);
  const q1 = sorted[Math.floor(sorted.length * 0.25)];
  const q3 = sorted[Math.floor(sorted.length * 0.75)];
  const iqr = q3 - q1;
  return { lower: q1 - 1.5 * iqr, upper: q3 + 1.5 * iqr };
}

function detectOrderingIssue(raw: RawRecord[]): OrderingIssue {
  let outOfOrder = false;
  for (let i = 1; i < raw.length; i++) {
    if (raw[i].date < raw[i - 1].date) {
      outOfOrder = true;
      break;
    }
  }
  return {
    type: "ordering",
    message: outOfOrder
      ? "Raw records are not consistently ordered by date; all API responses sort by date ascending before returning data."
      : "Raw records are already ordered by date.",
  };
}

function checkCompleteness(raw: RawRecord[], normalizedServices: Set<string>): CompletenessResult {
  const dates = new Set(raw.map((r) => r.date));
  const sortedDates = [...dates].sort();
  const sortedServices = [...normalizedServices].sort();
  const present = new Set(raw.map((r) => `${r.date}|${normalizeServiceName(r.service)}`));
  const missing: Array<{ date: string; service: string }> = [];
  for (const date of sortedDates) {
    for (const service of sortedServices) {
      if (!present.has(`${date}|${service}`)) {
        missing.push({ date, service });
      }
    }
  }
  return {
    expectedSlots: sortedDates.length * sortedServices.length,
    actualSlots: present.size,
    missing,
  };
}

export function runPipeline(raw: RawRecord[]): { cleaned: CleanedRecord[]; report: DataQualityReport } {
  const normalizedServices = new Set(raw.map((r) => normalizeServiceName(r.service)));

  // Duplicate detection first, so later statistics (medians/IQR) aren't skewed by double-counted rows.
  const seen = new Set<string>();
  const duplicates: DuplicateIssue[] = [];
  const dedupedWithFlag: Array<{ raw: RawRecord; normalizedService: string; isDuplicate: boolean }> = [];

  for (const r of raw) {
    const normalizedService = normalizeServiceName(r.service);
    const key = duplicateKey(r, normalizedService);
    const isDuplicate = seen.has(key);
    if (isDuplicate) {
      duplicates.push({ type: "duplicate", date: r.date, service: normalizedService, record: r });
    } else {
      seen.add(key);
    }
    dedupedWithFlag.push({ raw: r, normalizedService, isDuplicate });
  }

  // Median p95 per service, computed only from non-null, non-duplicate records.
  const p95ByService = new Map<string, number[]>();
  for (const { raw: r, normalizedService, isDuplicate } of dedupedWithFlag) {
    if (isDuplicate || r.p95_ms === null) continue;
    const list = p95ByService.get(normalizedService) ?? [];
    list.push(r.p95_ms);
    p95ByService.set(normalizedService, list);
  }
  const p95MedianByService = new Map<string, number | null>();
  for (const [service, values] of p95ByService) {
    p95MedianByService.set(service, median(values));
  }

  // IQR bounds per service on `requests`, computed only from non-duplicate records.
  const requestsByService = new Map<string, number[]>();
  for (const { raw: r, normalizedService, isDuplicate } of dedupedWithFlag) {
    if (isDuplicate) continue;
    const list = requestsByService.get(normalizedService) ?? [];
    list.push(r.requests);
    requestsByService.set(normalizedService, list);
  }
  const boundsByService = new Map<string, { lower: number; upper: number }>();
  for (const [service, values] of requestsByService) {
    boundsByService.set(service, iqrBounds(values));
  }

  const cleaned: CleanedRecord[] = [];
  const nullP95: NullP95Issue[] = [];
  const invalidCosts: InvalidCostIssue[] = [];
  const outliers: OutlierIssue[] = [];
  const namingOccurrences = new Map<string, { normalizedService: string; count: number }>();

  for (const { raw: r, normalizedService, isDuplicate } of dedupedWithFlag) {
    const p95Missing = r.p95_ms === null;
    const p95Estimate = p95Missing ? p95MedianByService.get(normalizedService) ?? null : null;
    if (p95Missing) {
      nullP95.push({ type: "null_p95", date: r.date, service: normalizedService, estimate: p95Estimate });
    }

    const isInvalidCost = r.cost_usd < 0;
    if (isInvalidCost) {
      invalidCosts.push({ type: "invalid_cost", date: r.date, service: normalizedService, cost_usd: r.cost_usd });
    }

    const bounds = boundsByService.get(normalizedService) ?? { lower: -Infinity, upper: Infinity };
    const isOutlier = !isDuplicate && (r.requests < bounds.lower || r.requests > bounds.upper);
    if (isOutlier) {
      outliers.push({ type: "outlier", date: r.date, service: normalizedService, metric: "requests", value: r.requests, bounds });
    }

    if (r.service !== normalizedService) {
      const entry = namingOccurrences.get(r.service) ?? { normalizedService, count: 0 };
      entry.count += 1;
      namingOccurrences.set(r.service, entry);
    }

    cleaned.push({
      ...r,
      normalizedService,
      originalService: r.service,
      isDuplicate,
      isInvalidCost,
      isOutlier,
      p95Missing,
      p95Estimate,
    });
  }

  cleaned.sort((a, b) => a.date.localeCompare(b.date));

  const namingInconsistencies: NamingIssue[] = [...namingOccurrences.entries()].map(([originalService, v]) => ({
    type: "naming_inconsistency",
    originalService,
    normalizedService: v.normalizedService,
    occurrences: v.count,
  }));

  const report: DataQualityReport = {
    totalRawRecords: raw.length,
    totalCleanRecords: cleaned.filter((c) => !c.isDuplicate).length,
    duplicates,
    nullP95,
    invalidCosts,
    outliers,
    namingInconsistencies,
    ordering: detectOrderingIssue(raw),
    completeness: checkCompleteness(raw, normalizedServices),
  };

  return { cleaned, report };
}
