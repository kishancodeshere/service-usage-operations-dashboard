import { describe, expect, it } from 'vitest';
import { formatCurrency, formatInt, formatMs, formatPercent } from '../format';

describe('format helpers', () => {
  it('formats integers with thousands separators', () => {
    expect(formatInt(44817354)).toBe('44,817,354');
  });

  it('formats currency with no cents', () => {
    expect(formatCurrency(16860.28)).toBe('$16,860');
  });

  it('formats percentage with 2 decimals by default', () => {
    expect(formatPercent(0.0037542377)).toBe('0.38%');
  });

  it('formats milliseconds rounded', () => {
    expect(formatMs(294.87)).toBe('295 ms');
  });
});
