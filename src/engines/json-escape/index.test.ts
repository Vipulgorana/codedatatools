import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { engine, JSON_ESCAPE_ERROR_CODES, JSON_ESCAPE_WARNING_CODES } from './index';
import { engine as unescape } from '../json-unescape';

const ctx = { progress: () => undefined };

describe('json-escape', () => {
  it('escapes quotes, backslashes, short controls and low C0 controls without normalizing newlines', () => {
    const raw = 'line1\r\n"quoted"\\path\t\b\f\x00\x1f/slash 😀 é';
    const body = engine(raw, undefined, ctx);
    expect(body.ok).toBe(true);
    expect(body.diagnostics).toEqual([]);
    expect(body.output).toBe('line1\\r\\n\\"quoted\\"\\\\path\\t\\b\\f\\u0000\\u001f/slash 😀 é');
    expect(JSON.parse(`"${body.output}"`)).toBe(raw);
  });

  it('supports wrapInQuotes, escapeSlash and escapeNonAscii (including surrogate pairs)', () => {
    const raw = 'a/b 😀 é';
    const wrapped = engine(
      raw,
      { wrapInQuotes: true, escapeSlash: true, escapeNonAscii: true },
      ctx,
    );
    expect(wrapped.ok).toBe(true);
    expect(wrapped.output).toBe('"a\\/b \\ud83d\\ude00 \\u00e9"');
    expect(JSON.parse(wrapped.output ?? '')).toBe(raw);
  });

  it('avoids double-escaping already escaped text unless explicitly re-submitted', () => {
    const first = engine('hello\nworld', undefined, ctx);
    expect(first.output).toBe('hello\\nworld');
    expect(unescape(first.output ?? '', undefined, ctx).output).toBe('hello\nworld');
  });

  it('emits INPUT_UNPAIRED_SURROGATE warning for lone UTF-16 surrogates', () => {
    const res = engine('ok\uD800end', undefined, ctx);
    expect(res.ok).toBe(true);
    expect(res.output).toBe('ok\\ud800end');
    expect(res.diagnostics).toEqual([
      {
        severity: 'warning',
        code: 'INPUT_UNPAIRED_SURROGATE',
        message:
          'The text contains half of a character (an unpaired surrogate). It was written as \\uXXXX, but other programs may refuse it.',
        line: 1,
        column: 3,
        offset: 2,
      },
    ]);
  });

  it('property: JSON.parse and json-unescape invert random well-formed Unicode strings', () => {
    let seed = 0x51a9c3d1;
    const rand = (n: number) => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed % n;
    };
    const pool = [
      'a',
      '"',
      '\\',
      '/',
      '\n',
      '\r',
      '\t',
      '\b',
      '\f',
      '\x00',
      '\x1b',
      ' ',
      'é',
      '中',
      '😀',
    ];
    for (let t = 0; t < 200; t++) {
      const len = rand(40);
      let s = '';
      for (let k = 0; k < len; k++) s += pool[rand(pool.length)];
      for (const opts of [
        { wrapInQuotes: false, escapeNonAscii: false, escapeSlash: false },
        { wrapInQuotes: true, escapeNonAscii: false, escapeSlash: true },
        { wrapInQuotes: true, escapeNonAscii: true, escapeSlash: false },
      ]) {
        const enc = engine(s, opts, ctx);
        expect(enc.ok).toBe(true);
        const out = enc.output ?? '';
        const asJson = opts.wrapInQuotes ? out : `"${out}"`;
        expect(JSON.parse(asJson)).toBe(s);
        expect(unescape(out, undefined, ctx).output).toBe(s);
      }
    }
  });

  it('matches documented error/warning codes', () => {
    const md = readFileSync('src/content/tools/json-escape.md', 'utf8');
    for (const code of [...JSON_ESCAPE_ERROR_CODES, ...JSON_ESCAPE_WARNING_CODES]) {
      expect(md).toContain(`code: ${code}`);
    }
  });
});
