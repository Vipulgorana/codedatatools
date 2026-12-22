import { describe, expect, it } from 'vitest';
import { createRunner } from '../../workspace/runner';
import type { WorkerLike } from '../../workspace/contracts';
import {
  REGEX_HARD_BYTES,
  REGEX_MAX_MATCHES,
  engine,
  runRegexTest,
  type RegexTestData,
} from './index';

describe('Regex Tester engine', () => {
  it('captures matches, numbered groups, named groups, indices, and replace preview safely', () => {
    const res = runRegexTest('2026-12-18 and 2027-01-05', {
      pattern: '(?<year>\\d{4})-(\\d{2})-(\\d{2})',
      flags: 'g',
      enableReplace: true,
      replacement: '$2/$3/$<year>',
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      const data = res.data as RegexTestData;
      expect(data.matchCount).toBe(2);
      expect(data.hasIndices).toBe(true);
      expect(data.matches[0]).toMatchObject({
        index: 1,
        match: '2026-12-18',
        start: 0,
        end: 10,
      });
      expect(data.matches[0]?.groups).toEqual([
        { index: 1, value: '2026', span: [0, 4] },
        { index: 2, value: '12', span: [5, 7] },
        { index: 3, value: '18', span: [8, 10] },
      ]);
      expect(data.matches[0]?.namedGroups).toEqual([{ name: 'year', value: '2026' }]);
      expect(data.replacedText).toBe('12/18/2026 and 01/05/2027');
    }
  });

  it('prevents zero-length match loops, avoids __proto__ hazards, and handles v flag', () => {
    const emptyRes = runRegexTest('😀a😀', { pattern: '\\b|(?=.)', flags: 'gu' });
    expect(emptyRes.ok).toBe(true);
    if (emptyRes.ok) {
      const d = emptyRes.data as RegexTestData;
      expect(d.matchCount).toBeGreaterThan(0);
      expect(d.truncated).toBe(false);
    }

    // Named group literally called "__proto__" must remain inert data
    const protoRes = runRegexTest('abc', { pattern: '(?<__proto__>abc)', flags: '' });
    expect(protoRes.ok).toBe(true);
    if (protoRes.ok) {
      const d = protoRes.data as RegexTestData;
      expect(d.matches[0]?.namedGroups).toEqual([{ name: '__proto__', value: 'abc' }]);
      expect(Object.getPrototypeOf(d.matches[0])).toBe(Object.prototype);
    }

    // ES2024 unicodeSets (v) flag set intersection on Node 24
    const vRes = runRegexTest('a 1 α', { pattern: '[\\p{Decimal_Number}]', flags: 'gv' });
    expect(vRes.ok).toBe(true);
    if (vRes.ok) {
      const d = vRes.data as RegexTestData;
      expect(d.matches.map((m) => m.match)).toEqual(['1']);
    }
  });

  it('enforces invalid syntax, flag conflicts, 1,000-match cap, and 512 KiB input cap', () => {
    const invalid = runRegexTest('abc', { pattern: '([unclosed', flags: 'g' });
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.diagnostics[0]?.code).toBe('REGEX_INVALID_PATTERN');
    }

    const conflict = runRegexTest('abc', { pattern: 'a', flags: 'uv' });
    expect(conflict.ok).toBe(false);
    if (!conflict.ok) {
      expect(conflict.diagnostics[0]?.code).toBe('REGEX_FLAG_CONFLICT');
    }

    const many = runRegexTest('a'.repeat(REGEX_MAX_MATCHES + 50), { pattern: 'a', flags: 'g' });
    expect(many.ok).toBe(true);
    if (many.ok) {
      const d = many.data as RegexTestData;
      expect(d.matchCount).toBe(REGEX_MAX_MATCHES);
      expect(d.truncated).toBe(true);
      expect(many.diagnostics[0]?.code).toBe('REGEX_MATCH_LIMIT');
    }

    const oversized = runRegexTest('a'.repeat(REGEX_HARD_BYTES + 1), { pattern: 'a', flags: 'g' });
    expect(oversized.ok).toBe(false);
    if (!oversized.ok) {
      expect(oversized.diagnostics[0]?.code).toBe('INPUT_TOO_LARGE');
    }
  });

  it('terminates hung ReDoS workers at timeout and runs subsequent expressions in a fresh worker', async () => {
    let spawned = 0;
    let terminated = 0;
    let onMsg: ((data: unknown) => void) | null = null;

    const runner = createRunner({
      workerThresholdBytes: 0,
      timeoutMs: 25,
      createWorker: (): WorkerLike => {
        spawned += 1;
        const mySpawn = spawned;
        return {
          postMessage(req) {
            const r = req as {
              runId: number;
              input: string;
              options: { pattern?: string; flags?: string };
            };
            // First worker simulates catastrophic ReDoS hang (never responds); second responds normally.
            if (mySpawn === 1) return;
            queueMicrotask(() => {
              const result = engine(r.input, r.options, { progress: () => undefined });
              onMsg?.({ type: 'result', runId: r.runId, result, durationMs: 1 });
            });
          },
          terminate() {
            terminated += 1;
          },
          onMessage(cb) {
            onMsg = cb;
          },
          onError() {
            // noop
          },
        };
      },
    });

    const hang = await runner.run(
      'aaaaaaaaaaaaaaaaaaaaaaaaaaaa!',
      { pattern: '^(a+)+$', flags: '' },
      { inputBytes: 29 },
    ).promise;
    expect(hang.kind).toBe('failed');
    if (hang.kind === 'failed') {
      expect(hang.code).toBe('TIMEOUT');
    }
    expect(terminated).toBe(1);

    const next = await runner.run('ok-123', { pattern: '\\d+', flags: 'g' }, { inputBytes: 6 })
      .promise;
    expect(spawned).toBe(2);
    expect(next.kind).toBe('result');
    if (next.kind === 'result' && next.result.ok) {
      expect((next.result.data as RegexTestData).matches[0]?.match).toBe('123');
    }
    runner.dispose();
  });
});
