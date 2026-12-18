import type { CleanedRecord } from "./types.js";
import { filterForAnalytics } from "./aggregate.js";

export const ALERT_THRESHOLDS = {
  errorRateThreshold: 0.02, // 2% of requests failing on a single day
  p95ThresholdMs: 500,
  sustainedTrendDays: 4, // consecutive days of worsening metric
  costSpikeMultiplier: 1.5, // vs trailing 7-day average
  costSpikeWindowDays: 7,
};

export type AlertSeverity = "warning" | "critical";
export type AlertRuleType = "threshold" | "trend";

export interface Alert {
  service: string;
  date: string;
  metric: "error_rate" | "p95_ms" | "cost_usd";
  ruleType: AlertRuleType;
  severity: AlertSeverity;
  message: string;
  value: number;
}

interface DailyMetric {
  date: string;
  service: string;
  requests: number;
  errors: number;
  errorRate: number;
  cost: number;
  p95Ms: number | null;
}

function buildDailyMetrics(records: CleanedRecord[]): DailyMetric[] {
  const analytics = filterForAnalytics(records); // default: duplicates excluded, outliers included
  const byKey = new Map<string, CleanedRecord[]>();
  for (const r of analytics) {
    const key = `${r.date}|${r.normalizedService}`;
    const list = byKey.get(key) ?? [];
    list.push(r);
    byKey.set(key, list);
  }
  return [...byKey.entries()]
    .map(([key, recs]) => {
      const [date, service] = key.split("|");
      const requests = recs.reduce((s, r) => s + r.requests, 0);
      const errors = recs.reduce((s, r) => s + r.errors, 0);
      const costRecs = recs.filter((r) => !r.isInvalidCost);
      const p95Recs = recs.filter((r) => !r.p95Missing);
      return {
        date,
        service,
        requests,
        errors,
        errorRate: requests > 0 ? errors / requests : 0,
        cost: costRecs.reduce((s, r) => s + r.cost_usd, 0),
        p95Ms: p95Recs.length > 0 ? p95Recs.reduce((s, r) => s + (r.p95_ms as number), 0) / p95Recs.length : null,
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

function groupByService(metrics: DailyMetric[]): Map<string, DailyMetric[]> {
  const byService = new Map<string, DailyMetric[]>();
  for (const m of metrics) {
    const list = byService.get(m.service) ?? [];
    list.push(m);
    byService.set(m.service, list);
  }
  for (const list of byService.values()) list.sort((a, b) => a.date.localeCompare(b.date));
  return byService;
}

export function computeAlerts(records: CleanedRecord[]): Alert[] {
  const metrics = buildDailyMetrics(records);
  const byService = groupByService(metrics);
  const alerts: Alert[] = [];

  for (const [service, days] of byService) {
    // Threshold alerts: single-day breach of a fixed documented limit.
    for (const d of days) {
      if (d.errorRate > ALERT_THRESHOLDS.errorRateThreshold) {
        alerts.push({
          service,
          date: d.date,
          metric: "error_rate",
          ruleType: "threshold",
          severity: d.errorRate > ALERT_THRESHOLDS.errorRateThreshold * 2 ? "critical" : "warning",
          message: `Error rate ${(d.errorRate * 100).toFixed(2)}% exceeded the ${(ALERT_THRESHOLDS.errorRateThreshold * 100).toFixed(0)}% threshold on ${d.date}.`,
          value: d.errorRate,
        });
      }
      if (d.p95Ms !== null && d.p95Ms > ALERT_THRESHOLDS.p95ThresholdMs) {
        alerts.push({
          service,
          date: d.date,
          metric: "p95_ms",
          ruleType: "threshold",
          severity: d.p95Ms > ALERT_THRESHOLDS.p95ThresholdMs * 2 ? "critical" : "warning",
          message: `P95 latency ${d.p95Ms.toFixed(0)}ms exceeded the ${ALERT_THRESHOLDS.p95ThresholdMs}ms threshold on ${d.date}.`,
          value: d.p95Ms,
        });
      }
    }

    // Sustained-trend alerts: N consecutive days of a worsening metric, flagged on the last day of the run.
    checkSustainedTrend(days, (d) => d.errorRate, service, "error_rate", alerts, (v) => `Error rate has increased for ${ALERT_THRESHOLDS.sustainedTrendDays} consecutive days, reaching ${(v * 100).toFixed(2)}% by ${days[days.length - 1].date}.`);
    checkSustainedTrend(days, (d) => d.p95Ms, service, "p95_ms", alerts, (v) => `P95 latency has increased for ${ALERT_THRESHOLDS.sustainedTrendDays} consecutive days, reaching ${v.toFixed(0)}ms by ${days[days.length - 1].date}.`);

    // Cost spike vs trailing average window.
    for (let i = ALERT_THRESHOLDS.costSpikeWindowDays; i < days.length; i++) {
      const window = days.slice(i - ALERT_THRESHOLDS.costSpikeWindowDays, i);
      const avg = window.reduce((s, d) => s + d.cost, 0) / window.length;
      const today = days[i];
      if (avg > 0 && today.cost > avg * ALERT_THRESHOLDS.costSpikeMultiplier) {
        alerts.push({
          service,
          date: today.date,
          metric: "cost_usd",
          ruleType: "threshold",
          severity: "warning",
          message: `Cost $${today.cost.toFixed(2)} on ${today.date} exceeded ${ALERT_THRESHOLDS.costSpikeMultiplier}x the trailing ${ALERT_THRESHOLDS.costSpikeWindowDays}-day average ($${avg.toFixed(2)}).`,
          value: today.cost,
        });
      }
    }
  }

  return alerts.sort((a, b) => a.date.localeCompare(b.date));
}

function checkSustainedTrend<T extends DailyMetric>(
  days: T[],
  metricFn: (d: T) => number | null,
  service: string,
  metric: Alert["metric"],
  alerts: Alert[],
  message: (lastValue: number) => string,
) {
  const n = ALERT_THRESHOLDS.sustainedTrendDays;
  for (let i = n - 1; i < days.length; i++) {
    const window = days.slice(i - n + 1, i + 1);
    const values = window.map(metricFn);
    if (values.some((v) => v === null)) continue;
    let increasing = true;
    for (let j = 1; j < values.length; j++) {
      if ((values[j] as number) <= (values[j - 1] as number)) {
        increasing = false;
        break;
      }
    }
    if (increasing) {
      alerts.push({
        service,
        date: days[i].date,
        metric,
        ruleType: "trend",
        severity: "warning",
        message: message(values[values.length - 1] as number),
        value: values[values.length - 1] as number,
      });
    }
  }
}
