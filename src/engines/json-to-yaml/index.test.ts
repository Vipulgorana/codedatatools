import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import YAML from 'yaml';
import {
  engine,
  JSON_TO_YAML_ERROR_CODES,
  JSON_TO_YAML_WARNING_CODES,
  YAML_MAX_DEPTH,
} from './index';

const ctx = { progress: () => undefined };

describe('json-to-yaml', () => {
  it('converts objects, nested arrays and preserves numeric spelling and key order', () => {
    const input =
      '{"10":"ten","2":"two","prec":1.00,"big":90071992547409931234,"neg":-0,"items":[{"id":1,"tags":[]},{},"end"]}';
    const res = engine(input, { indent: '2' }, ctx);
    expect(res.ok).toBe(true);
    expect(res.output).toBe(
      [
        '"10": ten',
        '"2": two',
        'prec: 1.00',
        'big: 90071992547409931234',
        'neg: -0',
        'items:',
        '  - id: 1',
        '    tags: []',
        '  - {}',
        '  - end',
      ].join('\n'),
    );
  });

  it('quotes YAML 1.1/1.2 ambiguous scalars, keys, indicators and control chars without unsafe tags', () => {
    const input = JSON.stringify({
      yes: 'yes',
      no: 'no',
      boolWord: 'true',
      numWord: '007',
      empty: '',
      spaced: ' lead ',
      colon: 'a: b',
      dash: '-item',
      time: '12:30',
      ctrl: 'a\tb\r\nc',
      multi: 'line1\nline2',
    });
    const res = engine(input, { indent: '4' }, ctx);
    expect(res.ok).toBe(true);
    const out = res.output ?? '';
    expect(out).not.toMatch(/!!/);
    expect(out).toContain('"yes": "yes"');
    expect(out).toContain('"no": "no"');
    expect(out).toContain('boolWord: "true"');
    expect(out).toContain('numWord: "007"');
    expect(out).toContain('empty: ""');
    expect(out).toContain('spaced: " lead "');
    expect(out).toContain('colon: "a: b"');
    expect(out).toContain('dash: "-item"');
    expect(out).toContain('time: "12:30"');
    expect(out).toContain('ctrl: "a\\tb\\r\\nc"');
    expect(out).toContain('multi: |-\n    line1\n    line2');
  });

  it('preserves duplicate keys with explicit warning and enforces nesting cap', () => {
    const dup = engine('{"k":1,"k":2}', undefined, ctx);
    expect(dup.ok).toBe(true);
    expect(dup.output).toBe('k: 1\nk: 2');
    expect(dup.diagnostics[0]?.code).toBe('JSON_DUPLICATE_KEY');

    const tooDeep = '['.repeat(YAML_MAX_DEPTH + 1) + ']'.repeat(YAML_MAX_DEPTH + 1);
    expect(engine(tooDeep, undefined, ctx).diagnostics[0]?.code).toBe('INPUT_TOO_DEEP');
  });

  it('matches documented error and warning codes', () => {
    const md = readFileSync('src/content/tools/json-to-yaml.md', 'utf8');
    for (const code of [...JSON_TO_YAML_ERROR_CODES, ...JSON_TO_YAML_WARNING_CODES]) {
      expect(md).toContain(`code: ${code}`);
    }
  });

  it('parses cleanly under an independent strict YAML 1.2 parser without coercion or unsafe tags', () => {
    const payload = {
      yes: 'yes',
      no: 'no',
      on: 'on',
      off: 'off',
      trueStr: 'true',
      falseStr: 'false',
      nullStr: 'null',
      tilde: '~',
      leadingZero: '007',
      sciStr: '1e10',
      nanStr: 'NaN',
      infStr: '.inf',
      emptyStr: '',
      multiline: 'alpha\nbeta\ngamma',
      flag: true,
      absent: null,
      count: 42,
      pi: 3.14,
      nested: [{ k: 'v', list: ['a', 'b: c', '#hash'] }],
    };
    const res = engine(JSON.stringify(payload), { indent: '2' }, ctx);
    expect(res.ok).toBe(true);
    const yamlText = res.output ?? '';
    const doc = YAML.parseDocument(yamlText, { strict: true });
    expect(doc.errors).toEqual([]);
    expect(doc.warnings).toEqual([]);
    const roundTripped = YAML.parse(yamlText, { strict: true }) as Record<string, unknown>;
    expect(roundTripped).toEqual(payload);
    expect(typeof roundTripped['yes']).toBe('string');
    expect(typeof roundTripped['trueStr']).toBe('string');
    expect(typeof roundTripped['nullStr']).toBe('string');
    expect(typeof roundTripped['leadingZero']).toBe('string');
    expect(typeof roundTripped['nanStr']).toBe('string');
    expect(typeof roundTripped['infStr']).toBe('string');
    expect(roundTripped['flag']).toBe(true);
    expect(roundTripped['absent']).toBeNull();
  });

  it('quotes strings that YAML 1.1 parsers resolve to dates or merge keys', () => {
    const values = { d: '2026-12-16', t: '2026-12-16T10:00:00Z', '<<': '=', v: '2026-12-16-beta' };
    const out = engine(JSON.stringify(values), undefined, ctx).output ?? '';
    expect(out).toContain('d: "2026-12-16"');
    expect(out).toContain('t: "2026-12-16T10:00:00Z"');
    expect(out).toContain('"<<": "="');
    expect(out).toContain('v: 2026-12-16-beta');
  });
});
