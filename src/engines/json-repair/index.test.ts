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
      '{"a": 1}\n{"b": 2}',
      '/* unclosed',
      "'unclosed",
      '{"a": 007}',
      '{"a": "x,\n "b": 1}',
      '{"a": "he said "hi" to"}',
      '{"a": 1}}',
      '[1, tru, 2]',
      'a: 1\nb: [1]',
    ]) {
      const res = repairJsonDetailed(bad, undefined, ctx);
      expect(res.ok, bad).toBe(false);
    }
  });

  it.each([
    ['{"a":1 "b":2}', '{"a":1,"b":2}', ['missing-comma']],
    ['[1 2 {"x":1}{"x":2}]', '[1,2,{"x":1},{"x":2}]', Array(3).fill('missing-comma')],
    ['{"a":[1,2}', '{"a":[1,2]}', ['missing-bracket']],
    ['{"a":[1,2', '{"a":[1,2]}', ['cut-off']],
    ['{"a":{"b":"hel', '{"a":{"b":"hel"}}', ['cut-off', 'cut-off']],
    ['{"a":1,"b":', '{"a":1}', ['cut-off', 'cut-off']],
    ['{"a":1,"nam', '{"a":1}', ['cut-off', 'cut-off']],
    ['[1,2,tr', '[1,2]', ['cut-off', 'cut-off']],
    ['{"a":"\\u00', '{"a":""}', ['cut-off', 'cut-off']],
    ['{"a":1,', '{"a":1}', ['trailing-comma', 'cut-off']],
    ['{“a”:“b”}', '{"a":"b"}', ['curly-quotes', 'curly-quotes']],
    ['[.5,+5,5.,-.5e3]', '[0.5,5,5,-0.5e3]', Array(4).fill('number')],
    ['{"dir":"C:\\data"}', '{"dir":"C:\\\\data"}', ['escape']],
    ['callback({"id":1});', '{"id":1}', ['surrounding-text', 'surrounding-text']],
    ['const x = {"id":1}', '{"id":1}', ['surrounding-text']],
    [
      'Here is the JSON:\n\n```json\n{"a":1}\n```\nAnything else?',
      '{"a":1}',
      ['surrounding-text', 'surrounding-text'],
    ],
  ])('mends the punctuation of %j without making up a value', (input, output, kinds) => {
    const res = repairJsonDetailed(input, { format: 'compact' }, ctx);
    expect(res.ok && res.output).toBe(output);
    expect(res.ok && res.changes.map((c) => c.kind)).toEqual(kinds);
  });

  it('mends any valid document that was cut off, and keeps what came before', () => {
    const doc = '{"a":[1,{"b":"x\\n\\u00e9","c":[true,null,-2.5e3]}],"d":{"e":"f"}}';
    for (let end = 1; end < doc.length; end++) {
      const res = repairJsonDetailed(doc.slice(0, end), { format: 'compact' }, ctx);
      if (!res.ok) {
        // Half a number has no value: "-", "-2." is fine and "-2.5e" is not.
        expect(doc.slice(0, end)).toMatch(/(?:-|e)$/);
        continue;
      }
      expect(validateJson(res.output, undefined, ctx).ok).toBe(true);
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
