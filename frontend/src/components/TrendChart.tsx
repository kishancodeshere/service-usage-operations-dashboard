import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from 'recharts';
import type { TrendPoint } from '../types';
import { EmptyState } from './EmptyState';

const COLORS = ['#2563eb', '#dc2626', '#16a34a', '#d97706', '#7c3aed', '#0891b2', '#db2777', '#4b5563'];

export function TrendChart({ trends, metric }: { trends: TrendPoint[]; metric: 'requests' | 'errorRate' | 'p95Ms' }) {
  if (trends.length === 0) {
    return <EmptyState title="No trend data" message="No records match the current filters." />;
  }

  const services = [...new Set(trends.map((t) => t.service))].sort();
  const dates = [...new Set(trends.map((t) => t.date))].sort();
  const byKey = new Map(trends.map((t) => [`${t.date}|${t.service}`, t]));

  const chartData = dates.map((date) => {
    const row: Record<string, number | string | null> = { date };
    for (const service of services) {
      const point = byKey.get(`${date}|${service}`);
      row[service] = point ? point[metric] : null;
    }
    return row;
  });

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.1} />
        <XAxis dataKey="date" tick={{ fontSize: 11 }} minTickGap={24} />
        <YAxis tick={{ fontSize: 11 }} width={48} />
        <Tooltip />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {services.map((service, i) => (
          <Line
            key={service}
            type="monotone"
            dataKey={service}
            stroke={COLORS[i % COLORS.length]}
            dot={false}
            strokeWidth={2}
            connectNulls
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
