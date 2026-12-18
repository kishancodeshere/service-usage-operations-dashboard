import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DataQualityPanel } from '../DataQualityPanel';
import type { DataQualityReport } from '../../types';

const report: DataQualityReport = {
  totalRawRecords: 241,
  totalCleanRecords: 240,
  duplicates: [{ type: 'duplicate', date: '2026-10-12', service: 'payments-api', record: {} }],
  nullP95: [],
  invalidCosts: [{ type: 'invalid_cost', date: '2026-10-09', service: 'search', cost_usd: -130.28 }],
  outliers: [],
  namingInconsistencies: [],
  ordering: { type: 'ordering', message: 'Raw records are not consistently ordered by date.' },
  completeness: { expectedSlots: 240, actualSlots: 239, missing: [{ date: '2026-10-19', service: 'web-gateway' }] },
};

describe('DataQualityPanel', () => {
  it('shows counts for issue types with findings and "0 found" for clean categories', () => {
    render(<DataQualityPanel report={report} />);
    expect(screen.getByText(/241 raw records loaded/)).toBeInTheDocument();
    expect(screen.getByText('Duplicate records')).toBeInTheDocument();
    expect(screen.getAllByText('0 found').length).toBeGreaterThan(0);
  });
});
