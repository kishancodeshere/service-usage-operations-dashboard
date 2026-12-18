# Service Usage Operations Dashboard

A full-stack operations dashboard for 30 days (Oct 1–30, 2026) of usage data across 8 services. Built to make every data-cleaning decision visible rather than hiding messy real-world data behind "clean" numbers.

## Tech stack

- **Backend:** Node.js, Express, TypeScript
- **Frontend:** React, Vite, TypeScript, Tailwind CSS v4, Recharts
- **Testing:** Vitest (+ React Testing Library on the frontend)

## Project structure

```
backend/
  src/
    data/
      raw.json          # verbatim copy of the uploaded dataset — never edited
      types.ts          # RawRecord, CleanedRecord, DataQualityReport
      pipeline.ts        # normalization, duplicate/outlier/null detection
      aggregate.ts        # summary / service rollup / trend math
      alerts.ts          # threshold + sustained-trend degradation rules
      loadData.ts         # loads raw.json, runs the pipeline once, caches result
      __tests__/          # pipeline, aggregation, alert unit tests
    routes/usage.ts        # the 6 REST endpoints
    server.ts
frontend/
  src/
    api/client.ts          # typed fetch wrappers
    components/            # KpiCard, charts, table, filters, alerts, quality panel
    pages/Dashboard.tsx     # page composition + filter state
    hooks/useAsync.ts       # loading/error/retry for each panel
```

## Setup and run

Requires Node 18+.

```bash
npm run install:all   # installs backend and frontend deps
npm run dev           # starts backend on :4000 and frontend on :5173 together
```

Open `http://localhost:5173`. The Vite dev server proxies `/api/*` to the backend.

Run all tests (backend + frontend) from the root:

```bash
npm test
```

## Data analysis and cleaning strategy

**Core principle:** raw data is never edited or overwritten. `backend/src/data/raw.json` is the untouched upload. Every anomaly is detected programmatically, flagged on the record, and listed in `GET /api/usage/quality` — nothing is dropped silently.

The dataset has 241 raw records. Here is exactly what was found and how it's handled:

| # | Issue | Detection | Handling |
|---|-------|-----------|----------|
| 1 | Duplicate `payments-api` record on 2026-10-12 (two byte-identical rows) | Exact match on `(date, normalizedService, region, requests, errors, p95_ms, cost_usd)` | Second copy flagged `isDuplicate`. Stays visible in `/api/usage` and the quality report; excluded from all aggregates. |
| 2 | Null `p95_ms` — `media-resize` (10-05), `auth-api` (10-15) | `p95_ms === null` | Raw `null` is **never overwritten**. Excluded from average-P95 calculations; the summary response reports `p95MissingCount` alongside the average. A separate `p95Estimate` field (median of that service's other valid days) is attached for chart display only, clearly distinct from the real field. |
| 3 | Negative `cost_usd` — `search` on 10-09 (`-130.28`) | `cost_usd < 0` | Flagged `isInvalidCost`. Raw negative value stays visible; excluded from cost totals (count of excluded records shown in the KPI). |
| 4 | Naming inconsistency — `payments-api` vs `Payments-API` | Case/whitespace mismatch after normalization | All records grouped under lowercase/trimmed `normalizedService`; original casing kept as `originalService`. Reported once per distinct original spelling. |
| 5 | Outlier — `Payments-API` (capitalized) on 10-19 with 588,035 requests (vs. a normal 49k–98k range) | Per-service IQR (Tukey) bounds on `requests` — **not a hardcoded threshold** | Flagged `isOutlier`. **Included by default** in KPIs/trends; `?excludeOutliers=true` (and the UI toggle) switches to the adjusted figures, with both sets of numbers computed and available so the effect is visible, not hidden. |
| 6 | Records not consistently ordered by date (breaks around 10-25/26) | Scan for any `date[i] < date[i-1]` | Presentation-only fix: all API responses sort by date ascending. Raw file itself is untouched. |
| 7 | A genuine data gap found during completeness checking: `web-gateway` has no record for 2026-10-19 | Live check: expected `services × dates` slots vs. actual slots present — computed from the data on every run, not hardcoded to any specific date | Reported in the quality report as a completeness gap. **Not backfilled** with invented numbers. |

Note on 2026-10-19 specifically: the raw data for that date contains **two independent findings that are reported separately and are not claimed to be related**:
- A completeness gap — no `web-gateway` record exists for that date (finding #7 above, found by the dynamic completeness check).
- An extra normalized-service record — both `payments-api` and `Payments-API` appear as separate rows on that date, and both normalize to `payments-api`, so `payments-api` has 2 records on 2026-10-19 where every other service/date combination has exactly 1 (this is the naming-inconsistency finding #4, plus the request-count outlier finding #5, both raised against that same extra row).

The dataset does not establish, and this project does not claim, that the extra `payments-api`/`Payments-API` record caused or replaced the missing `web-gateway` record — that would be speculation beyond what the data shows. Both facts are reported on their own merits by their own independent checks.

We also checked for a missing 2026-10-25 `web-gateway`/`ledger` record (the brief mentions out-of-order rows around this date) and confirmed both are present — it was an ordering artifact only, not a missing-record issue. The completeness check is a real, general-purpose rule that re-derives expected slots from the data on every run, so it would have caught a gap on any date, not just 10-19.

### Aggregation rules (exact, so KPIs are independently verifiable)

- **Total requests / total errors / error rate:** sum over all non-duplicate records (outliers included by default, excludable via `excludeOutliers`).
- **Total cost:** sum of `cost_usd` over non-duplicate, non-invalid-cost records. The excluded negative-cost record stays visible in the quality report.
- **Mean Daily P95** (labeled "Mean Daily P95" / "Average Daily P95" in the UI and API, not "Overall P95" — it is the arithmetic mean of each day's `p95_ms` value, not a percentile recomputed over all raw latency samples): mean of `p95_ms` over non-duplicate records where `p95_ms` is not null. `p95MissingCount` is reported alongside it.
- **Trends:** the same per-metric rules, applied per day/service.

### Alerts (`GET /api/usage/alerts`)

Thresholds and window sizes are named constants in `backend/src/data/alerts.ts` (`ALERT_THRESHOLDS`), not magic numbers buried in logic. The exact behavior of each rule, as implemented:

- **Threshold alerts — error rate:** flagged on any single day where `errors / requests > 2%` for that service. Severity is `critical` if it exceeds 4% (2× the threshold), otherwise `warning`.
- **Threshold alerts — P95:** flagged on any single day where that service's mean daily P95 exceeds 500ms. Severity is `critical` above 1000ms (2× the threshold), otherwise `warning`. Days with a missing P95 (`p95Ms === null`) are skipped, not treated as a breach.
- **Sustained-trend alerts (error rate and P95, checked independently):** for each service, its days are sorted chronologically (only days that actually have a record for that service — if a service is missing a day, the sequence skips over it rather than treating the gap as a date). A sliding window of exactly `sustainedTrendDays` (4) consecutive entries in that sequence is checked; if the metric is **strictly increasing** across all 4 (each value greater than the previous, ties do **not** count as an increase), an alert is raised dated on the last day of that window. If any day in the window has a null P95, the entire 4-day window is skipped (no alert) rather than just that one day. Because the check re-runs at every position, a longer streak of increases produces **one alert per overlapping 4-day window**, not just one alert for the whole streak — e.g. a 6-day uninterrupted rise produces 3 trend alerts, dated on days 4, 5, and 6 of the streak. This is the rule that surfaces the `search` service's worsening pattern through October; it is reported purely as "N consecutive days of increase," not as an asserted root cause or incident.
- **Cost spike alerts:** for each service, its days are sorted chronologically. For each day at index `i` (0-based within that service's own date sequence, not the calendar), the trailing window is the **7 days strictly before** it (`days[i-7 .. i-1]`) — **the current day's own cost is excluded from its own average**. If that day's cost exceeds `1.5×` the window's average, an alert fires. **Outliers are not excluded from this calculation** — cost spike alerts use `filterForAnalytics` with default options (`excludeOutliers: false`), so a day flagged as a statistical outlier on `requests` can still contribute to (or trigger) a cost spike alert, and its cost is included in other days' trailing averages too. **Insufficient history:** the loop only starts once a service has at least 7 prior days in its own sequence (`i >= 7`), so the first 7 days a service appears in the dataset can never trigger a cost-spike alert — there is no partial-window fallback and no error, those days are simply not evaluated for this rule.

Known limitation: the `reports` service runs with an inherently high P95 baseline (close to 1000ms most days), so it trips the P95 threshold rule frequently. This is accurate — the threshold is a fixed, documented value, not tuned per service — but in a real system you'd likely set per-service baselines. Left as-is for transparency rather than silently exempting it.

## API reference

All endpoints are served under `http://localhost:4000/api` (or via the frontend's `/api` proxy).

- `GET /api/usage?date=&service=&region=` — full cleaned record list with flags, filterable.
- `GET /api/usage/summary?services=&from=&to=&excludeOutliers=` — KPI totals; response includes both `includingOutliers` and `excludingOutliers` versions plus `requested` (the one matching your query).
- `GET /api/usage/services?...` — per-service rollups for the comparison chart/table.
- `GET /api/usage/trends?...` — daily per-service time series for the line chart.
- `GET /api/usage/alerts` — active degradation alerts.
- `GET /api/usage/quality` — the full data quality report described above.

Example:

```bash
curl "http://localhost:4000/api/usage/summary?excludeOutliers=true"
```

## Testing

- **Backend (18 tests):** duplicate detection, null-P95 handling (raw value preserved + estimate labeled), negative-cost handling, service-name normalization, IQR outlier detection, completeness checks (including a negative test — no false positive on dense data), KPI/summary math, date-range filtering, trend aggregation, and both alert rule types.
- **Frontend (9 tests):** KPI card rendering/formatting, filter bar interactions (search, service toggle, outlier toggle), data quality panel rendering.

Run with `npm test` from the repo root, or `npm run test --prefix backend` / `--prefix frontend` individually.

## Verified end-to-end

- `npm run dev` boots both servers from one command; confirmed via a headless-browser pass against the live app (desktop and mobile viewports) with no console errors.
- All 6 endpoints manually checked against the real 241-record dataset (counts match the table above: 1 duplicate, 2 null P95s, 1 invalid cost, 1 outlier, 1 naming inconsistency, 1 completeness gap).
- Production build (`npm run build`) passes type-checking and bundles cleanly.

## Known limitations

- No database — data loads from the JSON file into memory once at server start (sufficient for a static 30-day dataset; would need a DB and incremental ingestion for live data).
- The `reports` service's constant high-P95 baseline triggers frequent threshold alerts (see note above) — a real system would likely need per-service thresholds.
- Outlier detection uses IQR on `requests` only; cost and p95 outliers aren't separately flagged (cost outliers aren't in this dataset beyond the one negative value, which is handled separately as an invalid-value rule).
