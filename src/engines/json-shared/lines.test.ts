import { describe, expect, it } from 'vitest';
import { engine as toCsv } from '../json-to-csv';
import { engine as format } from '../json-format';
import { engine as minify } from '../json-minify';
import { engine as validate } from '../json-validate';
import type { JsonAstNode } from './ast';
import { parseDocuments } from './lines';

const ctx = { progress: () => undefined };
const LINES = '{"id": 1, "n": 1.0}\r\n\n  {"id": 12345678901234567890, "t": ["a, b"]}\n';

describe('JSON Lines', () => {
  it('checks, formats and minifies each record', () => {
    expect(validate(LINES, undefined, ctx).output).toContain('Records: 2');
    expect(minify(LINES).output).toBe('{"id":1,"n":1.0}\n{"id":12345678901234567890,"t":["a, b"]}');
    const pretty = format(LINES);
    expect(pretty.output).toBe(
      '{\n  "id": 1,\n  "n": 1.0\n}\n{\n  "id": 12345678901234567890,\n  "t": [\n    "a, b"\n  ]\n}',
    );
    expect(pretty.diagnostics[0]).toMatchObject({ severity: 'info', code: 'JSON_LINES' });
  });

  it('names the record, line and position of an error, and moves its fix there', () => {
    const input = '{"a":1}\n\n{"a":2,}\n{"a":3}';
    for (const engine of [validate, minify, toCsv]) {
      const [error] = engine(input, undefined as never, ctx).diagnostics;
      expect(error).toMatchObject({ code: 'JSON_TRAILING_COMMA', line: 3, column: 7, offset: 15 });
      expect(error?.message).toContain('Record 2: ');
      const edit = error?.fix?.edits[0];
      expect(edit && input.slice(0, edit.from) + input.slice(edit.to)).toBe(
        '{"a":1}\n\n{"a":2}\n{"a":3}',
      );
    }
  });

  it('leaves everything else to the check for one document', () => {
    for (const input of ['{"a":1} {"a":2}', '{\n}\n{\n}', '1\n2', '{"a":1}\nlog text', '[1]]\n[2]'])
      expect(minify(input).diagnostics[0]?.code, input).toBe('JSON_TRAILING_CONTENT');
    expect(minify('[\n{"a":1},\n{"a":2}\n]').output).toBe('[{"a":1},{"a":2}]');
  });

  it('becomes an array whose positions point into the input', () => {
    const parsed = parseDocuments(LINES, {}, ctx);
    if (!parsed.ok || parsed.root.kind !== 'array') throw new Error('no array');
    expect(parsed.root.items).toHaveLength(2);
    const check = (node: JsonAstNode) => {
      if (node.kind === 'array') node.items.forEach(check);
      else if (node.kind === 'object')
        for (const m of node.members) {
          expect(LINES.startsWith(m.rawKey, m.offset)).toBe(true);
          check(m.value);
        }
      else expect(LINES.startsWith(node.raw, node.offset)).toBe(true);
    };
    parsed.root.items.forEach(check);
    expect(toCsv(LINES, undefined, ctx).output).toBe(
      'id,n,t\n1,1.0,\n12345678901234567890,,"[""a, b""]"',
    );
  });
});
