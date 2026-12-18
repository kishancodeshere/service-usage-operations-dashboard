export function KpiCard({
  label,
  value,
  sublabel,
  tone = 'default',
}: {
  label: string;
  value: string;
  sublabel?: string;
  tone?: 'default' | 'warning' | 'critical';
}) {
  const toneClasses =
    tone === 'critical'
      ? 'border-red-200 dark:border-red-900'
      : tone === 'warning'
        ? 'border-amber-200 dark:border-amber-900'
        : 'border-slate-200 dark:border-slate-700';

  return (
    <div className={`rounded-lg border ${toneClasses} bg-white dark:bg-slate-900 p-4`}>
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-50">{value}</p>
      {sublabel && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{sublabel}</p>}
    </div>
  );
}
