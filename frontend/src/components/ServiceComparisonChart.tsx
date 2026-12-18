import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { ServiceRollup } from '../types';
import { EmptyState } from './EmptyState';
import { formatNumber } from '../lib/format';

export function ServiceComparisonChart({ services }: { services: ServiceRollup[] }) {
  if (services.length === 0) {
    return <EmptyState title="No service data" message="No records match the current filters." />;
  }

  const data = services.map((s) => ({ service: s.service, requests: s.totalRequests }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.1} />
        <XAxis dataKey="service" tick={{ fontSize: 11 }} interval={0} angle={-20} textAnchor="end" height={60} />
        <YAxis tick={{ fontSize: 11 }} width={48} tickFormatter={(v) => formatNumber(v)} />
        <Tooltip formatter={(v) => formatNumber(Number(v))} />
        <Bar dataKey="requests" fill="#2563eb" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
