import type { Alert } from '../types';
import { EmptyState } from './EmptyState';

export function AlertsPanel({ alerts }: { alerts: Alert[] }) {
  if (alerts.length === 0) {
    return <EmptyState title="No active alerts" message="No threshold breaches or sustained degradation trends detected." />;
  }

  const sorted = [...alerts].sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'critical' ? -1 : 1));

  return (
    <div className="space-y-2 max-h-80 overflow-y-auto">
      {sorted.map((a, i) => (
        <div
          key={i}
          className={`rounded-md border px-3 py-2 text-sm ${
            a.severity === 'critical'
              ? 'border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200'
              : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium">{a.service}</span>
            <span className="text-xs uppercase tracking-wide opacity-70">
              {a.ruleType === 'trend' ? 'sustained trend' : 'threshold'} · {a.date}
            </span>
          </div>
          <p className="mt-0.5">{a.message}</p>
        </div>
      ))}
    </div>
  );
}
