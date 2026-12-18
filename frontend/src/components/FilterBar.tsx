import type { Filters } from '../types';

const ALL_SERVICES = ['auth-api', 'payments-api', 'search', 'notifications', 'reports', 'media-resize', 'web-gateway', 'ledger'];

export function FilterBar({ filters, onChange }: { filters: Filters; onChange: (next: Filters) => void }) {
  function toggleService(service: string) {
    const next = filters.services.includes(service)
      ? filters.services.filter((s) => s !== service)
      : [...filters.services, service];
    onChange({ ...filters, services: next });
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 md:flex-row md:items-end md:flex-wrap">
      <div className="flex-1 min-w-[160px]">
        <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400" htmlFor="search">
          Search
        </label>
        <input
          id="search"
          type="text"
          value={filters.search}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
          placeholder="Search service..."
          className="w-full rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-1.5 text-sm"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400" htmlFor="from">
          From
        </label>
        <input
          id="from"
          type="date"
          value={filters.from}
          min="2026-10-01"
          max="2026-10-30"
          onChange={(e) => onChange({ ...filters, from: e.target.value })}
          className="rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-1.5 text-sm"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400" htmlFor="to">
          To
        </label>
        <input
          id="to"
          type="date"
          value={filters.to}
          min="2026-10-01"
          max="2026-10-30"
          onChange={(e) => onChange({ ...filters, to: e.target.value })}
          className="rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-1.5 text-sm"
        />
      </div>
      <div className="flex items-center gap-2 pb-1.5">
        <input
          id="excludeOutliers"
          type="checkbox"
          checked={filters.excludeOutliers}
          onChange={(e) => onChange({ ...filters, excludeOutliers: e.target.checked })}
          className="h-4 w-4"
        />
        <label htmlFor="excludeOutliers" className="text-sm text-slate-700 dark:text-slate-300">
          Exclude outliers
        </label>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {ALL_SERVICES.map((service) => (
          <button
            key={service}
            onClick={() => toggleService(service)}
            className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
              filters.services.includes(service)
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300'
            }`}
          >
            {service}
          </button>
        ))}
      </div>
    </div>
  );
}
