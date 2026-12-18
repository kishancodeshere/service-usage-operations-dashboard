import { useState } from 'react';
import type { DataQualityReport } from '../types';

function Section({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  if (count === 0) {
    return (
      <div className="flex items-center justify-between py-2 text-sm text-slate-500 dark:text-slate-400">
        <span>{title}</span>
        <span className="text-emerald-600 dark:text-emerald-400">0 found</span>
      </div>
    );
  }
  return (
    <div className="py-2">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between text-sm font-medium text-slate-800 dark:text-slate-100"
      >
        <span>{title}</span>
        <span className="rounded-full bg-amber-100 dark:bg-amber-900/50 px-2 py-0.5 text-xs text-amber-700 dark:text-amber-300">
          {count} {open ? '▲' : '▼'}
        </span>
      </button>
      {open && <div className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-400">{children}</div>}
    </div>
  );
}

export function DataQualityPanel({ report }: { report: DataQualityReport }) {
  return (
    <div className="divide-y divide-slate-100 dark:divide-slate-800">
      <p className="pb-2 text-xs text-slate-500 dark:text-slate-400">
        {report.totalRawRecords} raw records loaded · {report.totalCleanRecords} used for analytics (duplicates excluded,
        outliers included by default).
      </p>
      <Section title="Duplicate records" count={report.duplicates.length}>
        {report.duplicates.map((d, i) => (
          <p key={i}>
            {d.date} · {d.service} — excluded from analytics, kept in raw data
          </p>
        ))}
      </Section>
      <Section title="Missing P95 latency values" count={report.nullP95.length}>
        {report.nullP95.map((d, i) => (
          <p key={i}>
            {d.date} · {d.service} — raw value is null; estimate (median): {d.estimate ?? '—'} ms, labeled as estimate only
          </p>
        ))}
      </Section>
      <Section title="Invalid (negative) cost values" count={report.invalidCosts.length}>
        {report.invalidCosts.map((d, i) => (
          <p key={i}>
            {d.date} · {d.service} — raw cost ${d.cost_usd.toFixed(2)}, excluded from cost totals
          </p>
        ))}
      </Section>
      <Section title="Statistical outliers (requests)" count={report.outliers.length}>
        {report.outliers.map((d, i) => (
          <p key={i}>
            {d.date} · {d.service} — {d.value.toLocaleString()} requests, outside IQR bounds [
            {Math.round(d.bounds.lower).toLocaleString()}, {Math.round(d.bounds.upper).toLocaleString()}]
          </p>
        ))}
      </Section>
      <Section title="Service naming inconsistencies" count={report.namingInconsistencies.length}>
        {report.namingInconsistencies.map((d, i) => (
          <p key={i}>
            "{d.originalService}" normalized to "{d.normalizedService}" ({d.occurrences} occurrence
            {d.occurrences > 1 ? 's' : ''})
          </p>
        ))}
      </Section>
      <Section title="Data completeness gaps" count={report.completeness.missing.length}>
        {report.completeness.missing.map((d, i) => (
          <p key={i}>
            Missing record: {d.service} on {d.date}
          </p>
        ))}
      </Section>
      <div className="pt-2 text-xs text-slate-500 dark:text-slate-400">{report.ordering.message}</div>
    </div>
  );
}
