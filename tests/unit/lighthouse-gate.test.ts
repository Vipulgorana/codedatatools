import { describe, expect, it } from 'vitest';
import { evaluate, median, summarize } from '../../scripts/lighthouse.mjs';

const good = {
  performance: 0.99,
  accessibility: 1,
  'best-practices': 1,
  seo: 1,
  lcpMs: 1100,
  cls: 0,
  tbtMs: 40,
};

describe('Lighthouse gate (TESTING.md §6)', () => {
  it('uses the median run, so one slow run does not fail the gate', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(evaluate([good, { ...good, performance: 0.6 }, good]).failures).toEqual([]);
  });

  it.each([
    ['performance', 0.94],
    ['accessibility', 0.99],
    ['seo', 0.99],
    ['best-practices', 0.96],
    ['lcpMs', 2501],
    ['cls', 0.11],
  ])('fails when %s misses its gate', (key, value) => {
    const bad = { ...good, [key]: value };
    expect(evaluate([bad, bad, good]).failures).toEqual([expect.stringContaining(key)]);
  });

  it('fails when a score is missing or the page did not load', () => {
    const missing = { ...good, seo: null };
    expect(evaluate([good, good, missing]).failures).toHaveLength(1);
    expect(() => summarize({ requestedUrl: '/x', runtimeError: { message: 'NO_FCP' } })).toThrow(
      'NO_FCP',
    );
  });
});
