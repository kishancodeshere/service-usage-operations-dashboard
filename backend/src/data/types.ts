export interface RawRecord {
  date: string;
  service: string;
  region: string;
  requests: number;
  errors: number;
  p95_ms: number | null;
  cost_usd: number;
}

export interface CleanedRecord extends RawRecord {
  normalizedService: string;
  originalService: string;
  isDuplicate: boolean;
  isInvalidCost: boolean;
  isOutlier: boolean;
  p95Missing: boolean;
  p95Estimate: number | null;
}

export interface DuplicateIssue {
  type: "duplicate";
  date: string;
  service: string;
  record: RawRecord;
}

export interface NullP95Issue {
  type: "null_p95";
  date: string;
  service: string;
  estimate: number | null;
}

export interface InvalidCostIssue {
  type: "invalid_cost";
  date: string;
  service: string;
  cost_usd: number;
}

export interface OutlierIssue {
  type: "outlier";
  date: string;
  service: string;
  metric: "requests";
  value: number;
  bounds: { lower: number; upper: number };
}

export interface NamingIssue {
  type: "naming_inconsistency";
  originalService: string;
  normalizedService: string;
  occurrences: number;
}

export interface OrderingIssue {
  type: "ordering";
  message: string;
}

export interface CompletenessResult {
  expectedSlots: number;
  actualSlots: number;
  missing: Array<{ date: string; service: string }>;
}

export type QualityIssue =
  | DuplicateIssue
  | NullP95Issue
  | InvalidCostIssue
  | OutlierIssue
  | NamingIssue
  | OrderingIssue;

export interface DataQualityReport {
  totalRawRecords: number;
  totalCleanRecords: number;
  duplicates: DuplicateIssue[];
  nullP95: NullP95Issue[];
  invalidCosts: InvalidCostIssue[];
  outliers: OutlierIssue[];
  namingInconsistencies: NamingIssue[];
  ordering: OrderingIssue;
  completeness: CompletenessResult;
}
