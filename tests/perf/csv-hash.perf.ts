import { performance } from 'node:perf_hooks';
import { describe, expect, it } from 'vitest';
import { engine as csvToJson } from '../../src/engines/csv-to-json';
import { digest, type HashAlgorithm } from '../../src/engines/hash-generate/digest';

const ctx = { progress: () => undefined };
const KIB = 1024;

function medianMs(fn: () => void, runs = 5): number {
  const times = Array.from({ length: runs }, () => {
    const start = performance.now();
    fn();
    return performance.now() - start;
  }).sort((a, b) => a - b);
  return Number((times[Math.floor(runs / 2)] ?? 0).toFixed(1));
}

describe('Prompt 26 engine benchmarks', () => {
  it('measures CSV to JSON and hashing at the inline, preview and hard limits', () => {
    const results: Record<string, number> = {};
    const row = '12345,"Lovelace, Ada",02139,1250.50,true,2026-12-22,some ordinary text\n';
    for (const size of [128 * KIB, 512 * KIB, 9 * KIB * KIB]) {
      const csv = 'id,name,zip,balance,active,date,note\n' + row.repeat(size / row.length);
      const options = { indent: 'compact' as const };
      expect(csvToJson(csv, options, ctx).ok).toBe(true);
      results[`csv ${size / KIB} KiB`] = medianMs(() => csvToJson(csv, options, ctx));
    }
    // Worst cases: many equal headers, and rows far shorter than the header.
    const wide = 'a,'.repeat(4_999) + 'a\n1\n1\n';
    results['csv 5,000 equal headers'] = medianMs(() => csvToJson(wide, undefined, ctx));
    for (const algorithm of ['md5', 'sha1', 'sha256', 'sha384', 'sha512'] as HashAlgorithm[]) {
      for (const size of [128 * KIB, 10 * KIB * KIB]) {
        const bytes = new Uint8Array(size).fill(0xa7);
        results[`${algorithm} ${size / KIB} KiB`] = medianMs(() => digest(algorithm, bytes));
      }
    }
    console.log(results);
  }, 60_000);
});
