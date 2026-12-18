import { describe, it, expect } from "vitest";
import { runPipeline } from "../pipeline.js";
import { computeSummary, computeTrends, filterForAnalytics } from "../aggregate.js";
import { fixture } from "./fixtures.js";

describe("computeSummary: KPI calculations", () => {
  it("excludes duplicates from totals", () => {
    const { cleaned } = runPipeline(fixture);
    const summary = computeSummary(cleaned);
    // duplicate record (10-04 second copy) must not double-count its 92000 requests
    const analytics = filterForAnalytics(cleaned);
    expect(analytics.filter((r) => r.date === "2026-10-04" && r.normalizedService === "payments-api")).toHaveLength(1);
    expect(summary.duplicateCount).toBe(1);
  });

  it("excludes the negative-cost record from total cost by default", () => {
    const { cleaned } = runPipeline(fixture);
    const summary = computeSummary(cleaned);
    expect(summary.costExcludedCount).toBe(1);
    // total cost should not include the -50 record
    const analytics = filterForAnalytics(cleaned);
    const manualTotal = analytics.filter((r) => !r.isInvalidCost).reduce((s, r) => s + r.cost_usd, 0);
    expect(summary.totalCost).toBeCloseTo(manualTotal, 5);
  });

  it("excludes the null-p95 record from the average and reports the missing count", () => {
    const { cleaned } = runPipeline(fixture);
    const summary = computeSummary(cleaned);
    expect(summary.p95MissingCount).toBe(1);
    expect(summary.avgP95Ms).not.toBeNull();
  });

  it("includes outliers by default but excludes them when requested, changing totals", () => {
    const { cleaned } = runPipeline(fixture);
    const withOutliers = computeSummary(cleaned, { excludeOutliers: false });
    const withoutOutliers = computeSummary(cleaned, { excludeOutliers: true });
    expect(withOutliers.totalRequests).toBeGreaterThan(withoutOutliers.totalRequests);
    expect(withOutliers.outlierCount).toBe(1);
    expect(withoutOutliers.outlierCount).toBe(0);
  });
});

describe("date range filtering", () => {
  it("restricts results to the given [from, to] window", () => {
    const { cleaned } = runPipeline(fixture);
    const summary = computeSummary(cleaned, { from: "2026-10-01", to: "2026-10-02" });
    expect(summary.recordCount).toBe(
      filterForAnalytics(cleaned, { from: "2026-10-01", to: "2026-10-02" }).length,
    );
    const analytics = filterForAnalytics(cleaned, { from: "2026-10-01", to: "2026-10-02" });
    expect(analytics.every((r) => r.date >= "2026-10-01" && r.date <= "2026-10-02")).toBe(true);
  });
});

describe("computeTrends: trend calculations", () => {
  it("produces one aggregated point per date/service and sorts by date", () => {
    const { cleaned } = runPipeline(fixture);
    const trends = computeTrends(cleaned, { services: ["payments-api"] });
    const dates = trends.map((t) => t.date);
    expect(dates).toEqual([...dates].sort());
    // the duplicate day (10-04) should still be a single aggregated point, not two
    const oct04Points = trends.filter((t) => t.date === "2026-10-04");
    expect(oct04Points).toHaveLength(1);
  });
});
