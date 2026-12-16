import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  engine,
  JSON_REPAIR_ERROR_CODES,
  JSON_REPAIR_WARNING_CODES,
  REPAIR_DISPLAY_CHANGE_LIMIT,
  REPAIR_MAX_CHANGES,
  REPAIR_MAX_DEPTH,
  repairJsonDetailed,
} from './index';
import { engine as validateJson } from '../json-validate';

const ctx = { progress: () => undefined };

describe('json-repair', () => {
  it('repairs supported malformed JSON cases and produces a complete change log revalidated by strict scanner', () => {
    const messy = `{
      // trailing line comment
      /* block comment */
      unquotedKey: 'hello "world"',
      flags: [True, False, None,],
    }`;
    const res = repairJsonDetailed(messy, { format: '2' }, ctx);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(validateJson(res.output, undefined, ctx).ok).toBe(true);
    expect(JSON.parse(res.output)).toEqual({
      unquotedKey: 'hello "world"',
      flags: [true, false, null],
    });
    expect(res.changes.map((c) => c.kind)).toEqual([
      'comment',
      'comment',
      'unquoted-key',
      'single-quoted-string',
      'unquoted-key',
      'python-literal',
      'python-literal',
      'python-literal',
      'trailing-comma',
      'trailing-comma',
    ]);
    expect(res.diagnostics.map((d) => d.code)).toContain('REPAIR_APPLIED');
  });

  it('reports REPAIR_NO_CHANGES when input is already strict RFC 8259 JSON without losing precision', () => {
    const clean = '{"id":90071992547409931234,"val":1.00}';
    const res = repairJsonDetailed(clean, { format: 'compact' }, ctx);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.changes).toEqual([]);
    expect(res.output).toBe(clean);
    expect(res.diagnostics[0]?.code).toBe('REPAIR_NO_CHANGES');
  });

  it('rejects ambiguous constructs, missing values, undefined, NaN, Infinity, non-standard numbers and NDJSON', () => {
    for (const bad of [
      '{"missing": }',
      '{"missingColon" 1}',
      '[1,,2]',
      '{"a": NaN}',
      '{"a": Infinity}',
      '{"a": undefined}',
      '{"a": 0x10}',
      '{"a": .5}',
      '{"a": 1}\n{"b": 2}',
      '/* unclosed',
      "'unclosed",
    ]) {
      const res = repairJsonDetailed(bad, undefined, ctx);
      expect(res.ok, bad).toBe(false);
    }
  });

  it('reconciles 50 inline displayed changes vs 10,000 tracked changes cap with accurate total count', () => {
    const overDisplay = '[' + new Array(60).fill("'x'").join(',') + ']';
    const res = repairJsonDetailed(overDisplay, { format: 'compact' }, ctx);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.totalChanges).toBe(60);
    expect(res.changes).toHaveLength(60);
    expect(res.diagnostics.filter((d) => d.code === 'REPAIR_CHANGE')).toHaveLength(
      REPAIR_DISPLAY_CHANGE_LIMIT,
    );
    expect(res.diagnostics.map((d) => d.code)).toContain('REPAIR_CHANGE_LIMIT');

    const overCap = '[' + new Array(REPAIR_MAX_CHANGES + 25).fill("'x'").join(',') + ']';
    const capRes = repairJsonDetailed(overCap, { format: 'compact' }, ctx);
    expect(capRes.ok).toBe(true);
    if (!capRes.ok) return;
    expect(capRes.totalChanges).toBe(REPAIR_MAX_CHANGES + 25);
    expect(capRes.changes).toHaveLength(REPAIR_MAX_CHANGES);
    const limitDiag = capRes.diagnostics.find((d) => d.code === 'REPAIR_CHANGE_LIMIT');
    expect(limitDiag?.message).toContain('10,025');
    expect(limitDiag?.message).toContain('10,000');
  });

  it('enforces nesting limit cleanly and matches documented error and warning codes', () => {
    const tooDeep = '['.repeat(REPAIR_MAX_DEPTH + 1) + ']'.repeat(REPAIR_MAX_DEPTH + 1);
    const res = engine(tooDeep, undefined, ctx);
    expect(res.ok).toBe(false);
    expect(res.diagnostics[0]?.code).toBe('INPUT_TOO_DEEP');

    const md = readFileSync('src/content/tools/json-repair.md', 'utf8');
    for (const code of [...JSON_REPAIR_ERROR_CODES, ...JSON_REPAIR_WARNING_CODES]) {
      expect(md).toContain(`code: ${code}`);
    }
  });
});
