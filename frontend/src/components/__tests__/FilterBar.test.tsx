import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FilterBar } from '../FilterBar';
import type { Filters } from '../../types';

const baseFilters: Filters = { services: [], from: '2026-10-01', to: '2026-10-30', search: '', excludeOutliers: false };

describe('FilterBar', () => {
  it('calls onChange with updated search text', () => {
    const onChange = vi.fn();
    render(<FilterBar filters={baseFilters} onChange={onChange} />);
    fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'payments' } });
    expect(onChange).toHaveBeenCalledWith({ ...baseFilters, search: 'payments' });
  });

  it('toggles a service chip on and off', () => {
    const onChange = vi.fn();
    const { rerender } = render(<FilterBar filters={baseFilters} onChange={onChange} />);
    fireEvent.click(screen.getByText('payments-api'));
    expect(onChange).toHaveBeenCalledWith({ ...baseFilters, services: ['payments-api'] });

    const withService = { ...baseFilters, services: ['payments-api'] };
    rerender(<FilterBar filters={withService} onChange={onChange} />);
    fireEvent.click(screen.getByText('payments-api'));
    expect(onChange).toHaveBeenCalledWith({ ...withService, services: [] });
  });

  it('toggles the exclude outliers checkbox', () => {
    const onChange = vi.fn();
    render(<FilterBar filters={baseFilters} onChange={onChange} />);
    fireEvent.click(screen.getByLabelText('Exclude outliers'));
    expect(onChange).toHaveBeenCalledWith({ ...baseFilters, excludeOutliers: true });
  });
});
