import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { engine, JSON_UNESCAPE_ERROR_CODES, JSON_UNESCAPE_WARNING_CODES } from './index';
import { engine as escapeJson } from '../json-escape';

const ctx = { progress: () => undefined };

describe('json-unescape', () => {
  it('decodes both quoted strings and unquoted string bodies without silent trimming', () => {
    expect(engine('"  hello\\n\\t\\"world\\"\\/\\\\  "', undefined, ctx).output).toBe(
      '  hello\n\t"world"/\\  ',
    );
    expect(engine('  hello\\n\\t\\"world\\"  ', undefined, ctx).output).toBe(
      '  hello\n\t"world"  ',
    );
    expect(engine('"\\"inner\\""', undefined, ctx).output).toBe('"inner"');
  });

  it('performs strictly single-pass decoding without double-unescaping', () => {
    const once = engine('line1\\\\nline2', undefined, ctx);
    expect(once.ok).toBe(true);
    expect(once.output).toBe('line1\\nline2');
    const literalControl = engine('a\nb', undefined, ctx);
    expect(literalControl.ok).toBe(false);
    expect(literalControl.diagnostics[0]?.code).toBe('JSON_CONTROL_CHARACTER_IN_STRING');
  });

  it('decodes paired Unicode surrogate escapes cleanly and warns on lone surrogates', () => {
    const emoji = engine('\\uD83D\\uDE00 \\u00e9', undefined, ctx);
    expect(emoji.ok).toBe(true);
    expect(emoji.output).toBe('😀 é');
    expect(emoji.diagnostics).toEqual([]);

    const lone = engine('x\\uD800y', undefined, ctx);
    expect(lone.ok).toBe(true);
    expect(lone.output).toBe('x\uD800y');
    expect(lone.diagnostics[0]).toMatchObject({
      severity: 'warning',
      code: 'INPUT_UNPAIRED_SURROGATE',
      line: 1,
      column: 2,
      offset: 1,
    });
  });

  it('treats script-like or prototype strings safely as plain text', () => {
    const payload = '"<script>alert(1)</script>\\n__proto__"';
    const res = engine(payload, undefined, ctx);
    expect(res.ok).toBe(true);
    expect(res.output).toBe('<script>alert(1)</script>\n__proto__');
  });

  it('rejects invalid escapes, trailing slashes, unescaped quotes, unterminated quotes and trailing text', () => {
    expect(engine('bad\\x20', undefined, ctx).diagnostics[0]).toMatchObject({
      code: 'JSON_INVALID_ESCAPE',
      line: 1,
      column: 4,
      offset: 3,
    });
    expect(engine('bad\\', undefined, ctx).diagnostics[0]?.code).toBe('JSON_INVALID_ESCAPE');
    expect(engine('say "hi"', undefined, ctx).diagnostics[0]?.code).toBe('JSON_UNESCAPED_QUOTE');
    expect(engine('"unclosed', undefined, ctx).diagnostics[0]?.code).toBe(
      'JSON_UNTERMINATED_STRING',
    );
    expect(engine('"a" extra', undefined, ctx).diagnostics[0]?.code).toBe('JSON_TRAILING_CONTENT');
    expect(engine('plain', { inputMode: 'quoted' }, ctx).diagnostics[0]?.code).toBe(
      'JSON_EXPECTED_QUOTED_STRING',
    );
    expect(engine('"ok"', { inputMode: 'body' }, ctx).diagnostics[0]?.code).toBe(
      'JSON_UNESCAPED_QUOTE',
    );
  });

  it('round-trips arbitrary strings with json-escape across both quoted and body modes', () => {
    for (const s of ['', ' ', 'a\\b"c', '\n\r\t\b\f\x00\x1f', '😀\n中']) {
      const body = escapeJson(s, { wrapInQuotes: false }, ctx);
      const quoted = escapeJson(s, { wrapInQuotes: true, escapeNonAscii: true }, ctx);
      expect(engine(body.output ?? '', { inputMode: 'body' }, ctx).output).toBe(s);
      expect(engine(quoted.output ?? '', { inputMode: 'quoted' }, ctx).output).toBe(s);
    }
  });

  it('matches documented error/warning codes', () => {
    const md = readFileSync('src/content/tools/json-unescape.md', 'utf8');
    for (const code of [...JSON_UNESCAPE_ERROR_CODES, ...JSON_UNESCAPE_WARNING_CODES]) {
      expect(md).toContain(`code: ${code}`);
    }
  });
});
