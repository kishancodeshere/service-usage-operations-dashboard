export interface CleanedRecord {
  date: string;
  service: string;
  region: string;
  requests: number;
  errors: number;
  p95_ms: number | null;
  cost_usd: number;
  normalizedService: string;
  originalService: string;
  isDuplicate: boolean;
  isInvalidCost: boolean;
  isOutlier: boolean;
  p95Missing: boolean;
  p95Estimate: number | null;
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

export interface SummaryResponse {
  requested: Summary;
  includingOutliers: Summary;
  excludingOutliers: Summary;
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

export interface TrendPoint {
  date: string;
  service: string;
  requests: number;
  errors: number;
  errorRate: number;
  cost: number;
  p95Ms: number | null;
}

export type AlertSeverity = 'warning' | 'critical';
export type AlertRuleType = 'threshold' | 'trend';

export interface Alert {
  service: string;
  date: string;
  metric: 'error_rate' | 'p95_ms' | 'cost_usd';
  ruleType: AlertRuleType;
  severity: AlertSeverity;
  message: string;
  value: number;
}

export interface DataQualityReport {
  totalRawRecords: number;
  totalCleanRecords: number;
  duplicates: Array<{ type: 'duplicate'; date: string; service: string; record: unknown }>;
  nullP95: Array<{ type: 'null_p95'; date: string; service: string; estimate: number | null }>;
  invalidCosts: Array<{ type: 'invalid_cost'; date: string; service: string; cost_usd: number }>;
  outliers: Array<{ type: 'outlier'; date: string; service: string; metric: string; value: number; bounds: { lower: number; upper: number } }>;
  namingInconsistencies: Array<{ type: 'naming_inconsistency'; originalService: string; normalizedService: string; occurrences: number }>;
  ordering: { type: 'ordering'; message: string };
  completeness: { expectedSlots: number; actualSlots: number; missing: Array<{ date: string; service: string }> };
}

export interface Filters {
  services: string[];
  from: string;
  to: string;
  search: string;
  excludeOutliers: boolean;
}
