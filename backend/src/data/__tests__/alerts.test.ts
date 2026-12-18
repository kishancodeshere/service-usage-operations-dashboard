import { describe, it, expect } from "vitest";
import { runPipeline } from "../pipeline.js";
import { computeAlerts } from "../alerts.js";
import { trendFixture } from "./fixtures.js";

describe("computeAlerts: sustained trend detection", () => {
  it("flags a sustained-trend alert, not a root-cause assertion, for a monotonically worsening error rate", () => {
    const { cleaned } = runPipeline(trendFixture);
    const alerts = computeAlerts(cleaned);
    const trendAlert = alerts.find((a) => a.ruleType === "trend" && a.metric === "error_rate");
    expect(trendAlert).toBeDefined();
    expect(trendAlert?.message).toMatch(/consecutive days/);
  });

  it("does not raise a trend alert for a flat, non-worsening series", () => {
    const flat = trendFixture.map((r) => ({ ...r, errors: 500 }));
    const { cleaned } = runPipeline(flat);
    const alerts = computeAlerts(cleaned);
    expect(alerts.some((a) => a.ruleType === "trend" && a.metric === "error_rate")).toBe(false);
  });
});
