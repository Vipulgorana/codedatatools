import { gzipSync } from 'node:zlib';
import { it } from 'vitest';
import { prepare, search } from '../../src/lib/search';
import { buildSearchIndex, type IndexTool } from '../../src/search/index-data';
import { fixtureRegistry } from '../../src/dev/fixture-registry';

/**
 * Synthetic catalogues built by repeating the real 40-tool fixture metadata with unique names
 * (realistic field lengths). Reports median/p95 per query and index size; no pass/fail thresholds.
 */
const base = buildSearchIndex(fixtureRegistry());
function catalogue(n: number): IndexTool[] {
  return Array.from({ length: n }, (_, i) => {
    const t = base.tools[i % base.tools.length] as IndexTool;
    const round = Math.floor(i / base.tools.length);
    return round === 0
      ? t
      : { ...t, id: `${t.id}-${round}`, name: `${t.name} ${round}`, path: `${t.path}-${round}` };
  });
}
const QUERIES = [
  'j',
  'json',
  'json min',
  'compress json',
  'base64 decoder',
  'epoch',
  'convert',
  'xml to',
  'zzz',
  'css minifier',
  'uuid v7',
  'text',
];

it('search performance', { timeout: 120_000 }, () => {
  const rows: string[] = [];
  for (const n of [40, 217, 500]) {
    const tools = catalogue(n);
    const t0 = performance.now();
    const prepared = prepare(tools);
    const prepMs = performance.now() - t0;
    for (let w = 0; w < 50; w++) for (const q of QUERIES) search(prepared, q); // warm-up
    const samples: number[] = [];
    for (let r = 0; r < 200; r++)
      for (const q of QUERIES) {
        const s = performance.now();
        search(prepared, q, 8);
        samples.push(performance.now() - s);
      }
    samples.sort((a, b) => a - b);
    const pct = (p: number) => (samples[Math.floor(p * (samples.length - 1))] ?? 0).toFixed(3);
    const json = JSON.stringify({ ...base, tools });
    rows.push(
      `${String(n).padStart(4)} tools | prepare ${prepMs.toFixed(2)} ms | query median ${pct(0.5)} ms, p95 ${pct(0.95)} ms, max ${pct(1)} ms | index ${(json.length / 1024).toFixed(1)} KB raw / ${(gzipSync(json).length / 1024).toFixed(1)} KB gzip`,
    );
  }
  console.log(
    `\nNode ${process.version}, ${process.platform}/${process.arch}, ${QUERIES.length} queries × 200 runs\n${rows.join('\n')}`,
  );
});
