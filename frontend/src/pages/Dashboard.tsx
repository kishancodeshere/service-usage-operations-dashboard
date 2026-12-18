import { useMemo, useState } from 'react';
import { api } from '../api/client';
import { useAsync } from '../hooks/useAsync';
import { KpiCard } from '../components/KpiCard';
import { KpiCardSkeleton, ChartSkeleton, TableSkeleton } from '../components/Skeleton';
import { ErrorState } from '../components/ErrorState';
import { FilterBar } from '../components/FilterBar';
import { TrendChart } from '../components/TrendChart';
import { ServiceComparisonChart } from '../components/ServiceComparisonChart';
import { ServiceTable } from '../components/ServiceTable';
import { AlertsPanel } from '../components/AlertsPanel';
import { DataQualityPanel } from '../components/DataQualityPanel';
import { formatCurrency, formatInt, formatMs, formatPercent } from '../lib/format';
import type { Filters } from '../types';

const DEFAULT_FILTERS: Filters = {
  services: [],
  from: '2026-10-01',
  to: '2026-10-30',
  search: '',
  excludeOutliers: false,
};

export function Dashboard() {
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);

  const queryOpts = useMemo(
    () => ({ services: filters.services, from: filters.from, to: filters.to, excludeOutliers: filters.excludeOutliers }),
    [filters.services, filters.from, filters.to, filters.excludeOutliers],
  );

  const summary = useAsync(() => api.getSummary(queryOpts), [queryOpts]);
  const services = useAsync(() => api.getServices(queryOpts), [queryOpts]);
  const trends = useAsync(() => api.getTrends(queryOpts), [queryOpts]);
  const alerts = useAsync(() => api.getAlerts(), []);
  const quality = useAsync(() => api.getQuality(), []);

  const anyError = summary.error || services.error || trends.error || alerts.error || quality.error;

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-6">
      <header>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-50">Service Usage Operations Dashboard</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">October 2026 · 8 services · raw data preserved, cleaning decisions shown below</p>
      </header>

      {anyError && (
        <ErrorState
          message={anyError}
          onRetry={() => {
            summary.retry();
            services.retry();
            trends.retry();
            alerts.retry();
            quality.retry();
          }}
        />
      )}

      <FilterBar filters={filters} onChange={setFilters} />

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {summary.loading || !summary.data ? (
          Array.from({ length: 4 }).map((_, i) => <KpiCardSkeleton key={i} />)
        ) : (
          <>
            <KpiCard label="Total Requests" value={formatInt(summary.data.requested.totalRequests)} sublabel={`${summary.data.requested.recordCount} records`} />
            <KpiCard
              label="Error Rate"
              value={formatPercent(summary.data.requested.errorRate)}
              tone={summary.data.requested.errorRate > 0.02 ? 'critical' : 'default'}
              sublabel={`${formatInt(summary.data.requested.totalErrors)} errors`}
            />
            <KpiCard
              label="Total Cost"
              value={formatCurrency(summary.data.requested.totalCost)}
              sublabel={summary.data.requested.costExcludedCount > 0 ? `${summary.data.requested.costExcludedCount} invalid record(s) excluded` : undefined}
            />
            <KpiCard
              label="Mean Daily P95"
              value={summary.data.requested.avgP95Ms !== null ? formatMs(summary.data.requested.avgP95Ms) : '—'}
              sublabel={summary.data.requested.p95MissingCount > 0 ? `${summary.data.requested.p95MissingCount} missing value(s) excluded` : undefined}
            />
          </>
        )}
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4">
          <h2 className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-100">Degradation Alerts</h2>
          {alerts.loading ? <TableSkeleton /> : alerts.error ? <ErrorState message={alerts.error} onRetry={alerts.retry} /> : <AlertsPanel alerts={alerts.data?.alerts ?? []} />}
        </div>
        <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4">
          <h2 className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-100">Data Quality Warnings</h2>
          {quality.loading ? <TableSkeleton /> : quality.error ? <ErrorState message={quality.error} onRetry={quality.retry} /> : quality.data ? <DataQualityPanel report={quality.data} /> : null}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4">
          <h2 className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-100">Requests Trend</h2>
          {trends.loading ? <ChartSkeleton /> : trends.error ? <ErrorState message={trends.error} onRetry={trends.retry} /> : <TrendChart trends={trends.data?.trends ?? []} metric="requests" />}
        </div>
        <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4">
          <h2 className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-100">Service Comparison (Requests)</h2>
          {services.loading ? <ChartSkeleton /> : services.error ? <ErrorState message={services.error} onRetry={services.retry} /> : <ServiceComparisonChart services={services.data?.services ?? []} />}
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4">
        <h2 className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-100">Service Performance</h2>
        {services.loading ? <TableSkeleton /> : services.error ? <ErrorState message={services.error} onRetry={services.retry} /> : <ServiceTable services={services.data?.services ?? []} search={filters.search} />}
      </section>
    </div>
  );
}
