import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { KpiCard } from '../KpiCard';

describe('KpiCard', () => {
  it('renders the label and formatted value', () => {
    render(<KpiCard label="Total Requests" value="44,817,354" sublabel="240 records" />);
    expect(screen.getByText('Total Requests')).toBeInTheDocument();
    expect(screen.getByText('44,817,354')).toBeInTheDocument();
    expect(screen.getByText('240 records')).toBeInTheDocument();
  });
});
