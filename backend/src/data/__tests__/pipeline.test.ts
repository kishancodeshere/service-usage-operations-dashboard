import { describe, it, expect } from "vitest";
import { runPipeline, normalizeServiceName } from "../pipeline.js";
import { fixture } from "./fixtures.js";

describe("normalizeServiceName", () => {
  it("lowercases and trims", () => {
    expect(normalizeServiceName("Payments-API")).toBe("payments-api");
    expect(normalizeServiceName("  payments-api ")).toBe("payments-api");
  });
});

describe("runPipeline: duplicate detection", () => {
  it("flags the second identical record as a duplicate and lists it in the report", () => {
    const { cleaned, report } = runPipeline(fixture);
    const dup = cleaned.filter((r) => r.date === "2026-10-04" && r.normalizedService === "payments-api");
    expect(dup).toHaveLength(2);
    expect(dup[0].isDuplicate).toBe(false);
    expect(dup[1].isDuplicate).toBe(true);
    expect(report.duplicates).toHaveLength(1);
    expect(report.duplicates[0].date).toBe("2026-10-04");
  });

  it("keeps duplicates visible in the cleaned record set", () => {
    const { cleaned } = runPipeline(fixture);
    expect(cleaned.length).toBe(fixture.length);
  });
});

describe("runPipeline: null p95 handling", () => {
  it("preserves raw null and attaches a labeled median estimate without overwriting it", () => {
    const { cleaned, report } = runPipeline(fixture);
    const nullRecord = cleaned.find((r) => r.date === "2026-10-05");
    expect(nullRecord?.p95_ms).toBeNull();
    expect(nullRecord?.p95Missing).toBe(true);
    expect(nullRecord?.p95Estimate).not.toBeNull();
    expect(report.nullP95).toHaveLength(1);
  });
});

describe("runPipeline: negative cost handling", () => {
  it("flags negative cost without altering the raw value", () => {
    const { cleaned, report } = runPipeline(fixture);
    const negRecord = cleaned.find((r) => r.date === "2026-10-07");
    expect(negRecord?.cost_usd).toBe(-50);
    expect(negRecord?.isInvalidCost).toBe(true);
    expect(report.invalidCosts).toHaveLength(1);
  });
});

describe("runPipeline: service name normalization", () => {
  it("groups Payments-API under payments-api and reports the naming inconsistency", () => {
    const { cleaned, report } = runPipeline(fixture);
    const capitalized = cleaned.find((r) => r.originalService === "Payments-API");
    expect(capitalized?.normalizedService).toBe("payments-api");
    expect(report.namingInconsistencies).toHaveLength(1);
    expect(report.namingInconsistencies[0].normalizedService).toBe("payments-api");
  });
});

describe("runPipeline: outlier detection", () => {
  it("flags the 600000-request record as a statistical outlier for payments-api via IQR, not a hardcoded value", () => {
    const { cleaned, report } = runPipeline(fixture);
    const outlierRecord = cleaned.find((r) => r.requests === 600000);
    expect(outlierRecord?.isOutlier).toBe(true);
    expect(report.outliers.some((o) => o.value === 600000)).toBe(true);
  });

  it("does not flag normal-range records as outliers", () => {
    const { cleaned } = runPipeline(fixture);
    const normalRecord = cleaned.find((r) => r.date === "2026-10-01" && r.normalizedService === "payments-api");
    expect(normalRecord?.isOutlier).toBe(false);
  });
});

describe("runPipeline: completeness", () => {
  it("reports no false missing-record claims for a dense, consistent fixture", () => {
    const dense = [
      { date: "2026-10-01", service: "a", region: "r", requests: 1, errors: 0, p95_ms: 1, cost_usd: 1 },
      { date: "2026-10-02", service: "a", region: "r", requests: 1, errors: 0, p95_ms: 1, cost_usd: 1 },
    ];
    const { report } = runPipeline(dense);
    expect(report.completeness.missing).toHaveLength(0);
    expect(report.completeness.expectedSlots).toBe(report.completeness.actualSlots);
  });

  it("detects a genuine gap when one is present", () => {
    const sparse = [
      { date: "2026-10-01", service: "a", region: "r", requests: 1, errors: 0, p95_ms: 1, cost_usd: 1 },
      { date: "2026-10-01", service: "b", region: "r", requests: 1, errors: 0, p95_ms: 1, cost_usd: 1 },
      { date: "2026-10-02", service: "a", region: "r", requests: 1, errors: 0, p95_ms: 1, cost_usd: 1 },
      // 'b' missing on 10-02
    ];
    const { report } = runPipeline(sparse);
    expect(report.completeness.missing).toHaveLength(1);
    expect(report.completeness.missing[0]).toEqual({ date: "2026-10-02", service: "b" });
  });
});
