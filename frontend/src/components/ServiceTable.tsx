import type { ServiceRollup } from '../types';
import { EmptyState } from './EmptyState';
import { formatCurrency, formatInt, formatMs, formatPercent } from '../lib/format';

export function ServiceTable({ services, search }: { services: ServiceRollup[]; search: string }) {
  const filtered = services.filter((s) => s.service.toLowerCase().includes(search.toLowerCase()));

  if (filtered.length === 0) {
    return <EmptyState title="No matching services" message="Try a different search term or clear your filters." />;
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 dark:bg-slate-800 text-left text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
          <tr>
            <th className="px-4 py-2 font-medium">Service</th>
            <th className="px-4 py-2 font-medium text-right">Requests</th>
            <th className="px-4 py-2 font-medium text-right">Errors</th>
            <th className="px-4 py-2 font-medium text-right">Error Rate</th>
            <th className="px-4 py-2 font-medium text-right">Mean Daily P95</th>
            <th className="px-4 py-2 font-medium text-right">Cost</th>
            <th className="px-4 py-2 font-medium text-right">Outliers</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {filtered.map((s) => (
            <tr key={s.service} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
              <td className="px-4 py-2 font-medium text-slate-800 dark:text-slate-100">{s.service}</td>
              <td className="px-4 py-2 text-right tabular-nums">{formatInt(s.totalRequests)}</td>
              <td className="px-4 py-2 text-right tabular-nums">{formatInt(s.totalErrors)}</td>
              <td
                className={`px-4 py-2 text-right tabular-nums ${s.errorRate > 0.02 ? 'text-red-600 dark:text-red-400 font-medium' : ''}`}
              >
                {formatPercent(s.errorRate)}
              </td>
              <td
                className={`px-4 py-2 text-right tabular-nums ${s.avgP95Ms !== null && s.avgP95Ms > 500 ? 'text-amber-600 dark:text-amber-400 font-medium' : ''}`}
              >
                {s.avgP95Ms !== null ? formatMs(s.avgP95Ms) : '—'}
              </td>
              <td className="px-4 py-2 text-right tabular-nums">{formatCurrency(s.totalCost)}</td>
              <td className="px-4 py-2 text-right tabular-nums">{s.outlierCount > 0 ? s.outlierCount : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
