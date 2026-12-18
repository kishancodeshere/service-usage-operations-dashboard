import type { RawRecord } from "../types.js";

/** Small handcrafted fixture mirroring the real anomalies, not the full 241-row dataset. */
export const fixture: RawRecord[] = [
  { date: "2026-10-01", service: "payments-api", region: "ap-south-1", requests: 90000, errors: 400, p95_ms: 180, cost_usd: 90 },
  { date: "2026-10-02", service: "payments-api", region: "ap-south-1", requests: 91000, errors: 410, p95_ms: 182, cost_usd: 91 },
  { date: "2026-10-03", service: "payments-api", region: "ap-south-1", requests: 89000, errors: 390, p95_ms: 178, cost_usd: 89 },
  { date: "2026-10-04", service: "payments-api", region: "ap-south-1", requests: 92000, errors: 420, p95_ms: 181, cost_usd: 92 },
  // duplicate of 10-04
  { date: "2026-10-04", service: "payments-api", region: "ap-south-1", requests: 92000, errors: 420, p95_ms: 181, cost_usd: 92 },
  // null p95
  { date: "2026-10-05", service: "payments-api", region: "ap-south-1", requests: 90500, errors: 400, p95_ms: null, cost_usd: 90.5 },
  // naming inconsistency + outlier (way above IQR bounds for this service)
  { date: "2026-10-06", service: "Payments-API", region: "ap-south-1", requests: 600000, errors: 700, p95_ms: 46, cost_usd: 140 },
  // negative cost
  { date: "2026-10-07", service: "payments-api", region: "ap-south-1", requests: 90200, errors: 405, p95_ms: 179, cost_usd: -50 },
  // a second service for cross-service aggregation checks
  { date: "2026-10-01", service: "auth-api", region: "ap-south-1", requests: 180000, errors: 260, p95_ms: 90, cost_usd: 40 },
  { date: "2026-10-02", service: "auth-api", region: "ap-south-1", requests: 181000, errors: 400, p95_ms: 100, cost_usd: 41 },
];

/** Daily series for one service with a clean, monotonically worsening error rate, for sustained-trend alert tests. */
export const trendFixture: RawRecord[] = [
  { date: "2026-10-01", service: "search", region: "ap-southeast-1", requests: 100000, errors: 500, p95_ms: 200, cost_usd: 100 },
  { date: "2026-10-02", service: "search", region: "ap-southeast-1", requests: 100000, errors: 600, p95_ms: 220, cost_usd: 100 },
  { date: "2026-10-03", service: "search", region: "ap-southeast-1", requests: 100000, errors: 700, p95_ms: 240, cost_usd: 100 },
  { date: "2026-10-04", service: "search", region: "ap-southeast-1", requests: 100000, errors: 800, p95_ms: 260, cost_usd: 100 },
  { date: "2026-10-05", service: "search", region: "ap-southeast-1", requests: 100000, errors: 900, p95_ms: 280, cost_usd: 100 },
];
