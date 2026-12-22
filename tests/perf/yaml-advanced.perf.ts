import { performance } from 'node:perf_hooks';
import { describe, it, expect } from 'vitest';
import { formatYaml } from '../../src/engines/yaml-format';
import { yamlToJson } from '../../src/engines/yaml-to-json';
import { convertTimestamp } from '../../src/engines/unix-timestamp';
import { parseCronExpression } from '../../src/engines/cron-parse';
import { runRegexTest } from '../../src/engines/regex-test';

function measure(fn: () => { ok: boolean }, runs = 5) {
  const times: number[] = [];
  let last = { ok: false };
  for (let i = 0; i < runs; i += 1) {
    const t0 = performance.now();
    last = fn();
    times.push(performance.now() - t0);
  }
  times.sort((a, b) => a - b);
  return {
    medianMs: Number((times[Math.floor(runs / 2)] ?? 0).toFixed(2)),
    maxMs: Number((times[runs - 1] ?? 0).toFixed(2)),
    ok: last.ok,
  };
}

describe('Prompt 18 YAML & advanced engine benchmarks', () => {
  it('measures latency and resource guard cutoffs across input scales', () => {
    const makeYaml = (n: number, pad = '') =>
      Array.from(
        { length: n },
        (_, i) => `svc_${i}:\n  host: node-${i}${pad}\n  port: ${8000 + i}\n  tags: [prod, v1]\n`,
      ).join('');
    const y1k = makeYaml(15);
    const y256k = makeYaml(4000);
    const y16mValid = makeYaml(8000, '-' + 'x'.repeat(130));
    const y132kNodes = makeYaml(22000);
    const yOver = makeYaml(34000);
    const bomb = [
      'a: &a [x, x, x, x, x, x, x, x, x, x]',
      'b: &b [*a, *a, *a, *a, *a, *a, *a, *a, *a, *a]',
      'c: &c [*b, *b, *b, *b, *b, *b, *b, *b, *b, *b]',
      'd: [*c, *c, *c, *c, *c]',
    ].join('\n');
    const txt495k = '2026-12-18 '.repeat(45000);

    const results = {
      yamlFormat_1k: { bytes: Buffer.byteLength(y1k), ...measure(() => formatYaml(y1k)) },
      yamlFormat_256k: { bytes: Buffer.byteLength(y256k), ...measure(() => formatYaml(y256k)) },
      yamlFormat_1_6m_valid: {
        bytes: Buffer.byteLength(y16mValid),
        ...measure(() => formatYaml(y16mValid), 3),
      },
      yamlFormat_132kNodes_cap: {
        bytes: Buffer.byteLength(y132kNodes),
        ...measure(() => formatYaml(y132kNodes), 3),
      },
      yamlFormat_over2m: {
        bytes: Buffer.byteLength(yOver),
        ...measure(() => formatYaml(yOver), 3),
      },
      yamlToJson_1_6m_valid: {
        bytes: Buffer.byteLength(y16mValid),
        ...measure(() => yamlToJson(y16mValid), 3),
      },
      yamlAliasBomb: measure(() => yamlToJson(bomb)),
      unixTimestamp: measure(() =>
        convertTimestamp('1772955000000', { timeZone: 'America/New_York' }),
      ),
      cron25RunsDst: measure(() =>
        parseCronExpression('*/15 9-17 * * 1-5', { timeZone: 'America/New_York', count: 25 }),
      ),
      regex_1k: measure(() =>
        runRegexTest('2026-12-18 '.repeat(90), {
          pattern: '(?<year>\\d{4})-(\\d{2})-(\\d{2})',
          flags: 'g',
        }),
      ),
      regex_495k_1kcap: {
        bytes: Buffer.byteLength(txt495k),
        ...measure(
          () =>
            runRegexTest(txt495k, {
              pattern: '(\\d{4})-(\\d{2})-(\\d{2})',
              flags: 'g',
            }),
          3,
        ),
      },
    };

    console.log('PROMPT_18_BENCHMARKS:', JSON.stringify(results, null, 2));
    expect(results.yamlFormat_over2m.ok).toBe(false);
    expect(results.yamlFormat_132kNodes_cap.ok).toBe(false);
    expect(results.yamlAliasBomb.ok).toBe(false);
    expect(results.yamlFormat_1_6m_valid.ok).toBe(true);
    expect(results.yamlToJson_1_6m_valid.ok).toBe(true);
  });
});
