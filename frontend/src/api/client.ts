import type { Alert, CleanedRecord, DataQualityReport, ServiceRollup, SummaryResponse, TrendPoint } from '../types';

interface QueryOpts {
  services?: string[];
  from?: string;
  to?: string;
  excludeOutliers?: boolean;
}

function buildQuery(opts: QueryOpts = {}): string {
  const params = new URLSearchParams();
  if (opts.services && opts.services.length > 0) params.set('services', opts.services.join(','));
  if (opts.from) params.set('from', opts.from);
  if (opts.to) params.set('to', opts.to);
  if (opts.excludeOutliers) params.set('excludeOutliers', 'true');
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Request to ${url} failed with status ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getUsage: (params: { date?: string; service?: string; region?: string } = {}) => {
    const q = new URLSearchParams();
    if (params.date) q.set('date', params.date);
    if (params.service) q.set('service', params.service);
    if (params.region) q.set('region', params.region);
    const qs = q.toString();
    return getJson<{ count: number; records: CleanedRecord[] }>(`/api/usage${qs ? `?${qs}` : ''}`);
  },
  getSummary: (opts: QueryOpts = {}) => getJson<SummaryResponse>(`/api/usage/summary${buildQuery(opts)}`),
  getServices: (opts: QueryOpts = {}) => getJson<{ services: ServiceRollup[] }>(`/api/usage/services${buildQuery(opts)}`),
  getTrends: (opts: QueryOpts = {}) => getJson<{ trends: TrendPoint[] }>(`/api/usage/trends${buildQuery(opts)}`),
  getAlerts: () => getJson<{ alerts: Alert[] }>('/api/usage/alerts'),
  getQuality: () => getJson<DataQualityReport>('/api/usage/quality'),
};
