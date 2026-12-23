import { performance } from 'node:perf_hooks';
import { expect, it } from 'vitest';
import { buildXmlTree, matchesXmlRow } from '../../src/engines/xml-viewer';

function medianMs(fn: () => void, runs = 5): number {
  const times = Array.from({ length: runs }, () => {
    const start = performance.now();
    fn();
    return performance.now() - start;
  }).sort((a, b) => a - b);
  return Number((times[Math.floor(runs / 2)] ?? 0).toFixed(1));
}

it('measures tree building and filtering at the inline and hard limits', () => {
  const results: Record<string, number> = {};
  const item = (text: number) =>
    `<item id="1" kind="part"><name>${'n'.repeat(text)}</name><price>12.50</price></item>\n`;
  // Longer names at 10 MiB keep the document under the row limit.
  for (const [bytes, text] of [
    [128 * 1024, 20],
    [10 * 1024 * 1024 - 32, 60],
  ] as const) {
    const row = item(text);
    const xml = `<list>${row.repeat(Math.floor(bytes / row.length))}</list>`;
    const res = buildXmlTree(xml);
    if (!res.ok) throw new Error(JSON.stringify(res.diagnostics));
    const { tree } = res;
    const label = `${Math.round(bytes / 1024)} KiB, ${tree.nodeCount} rows`;
    results[`build ${label}`] = medianMs(() => expect(buildXmlTree(xml).ok).toBe(true));
    for (const query of ['12.5', 'item/price'])
      results[`filter "${query}" ${label}`] = medianMs(() => {
        for (let id = 0; id < tree.nodeCount; id++) matchesXmlRow(tree, id, query);
      });
  }
  console.log(results);
}, 60_000);
