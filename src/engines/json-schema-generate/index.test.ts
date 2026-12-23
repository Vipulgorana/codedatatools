import { describe, expect, it } from 'vitest';
import { validateJsonSchema } from '../json-schema-validate';
import {
  engine,
  GENERATE_MAX_DEPTH,
  JSON_SCHEMA_GENERATE_CODES,
  type JsonSchemaGenerateOptions,
} from './index';

const run = (input: string, options?: JsonSchemaGenerateOptions) =>
  engine(input, options, { progress: () => undefined });
/** The schema without $schema. */
const schema = (value: unknown, options?: JsonSchemaGenerateOptions) => {
  const result = run(typeof value === 'string' ? value : JSON.stringify(value), options);
  expect(result.ok).toBe(true);
  const parsed = JSON.parse(result.output ?? '') as Record<string, unknown>;
  expect(Object.keys(parsed)[0]).toBe('$schema');
  delete parsed['$schema'];
  return parsed;
};
const codes = (input: string, options?: JsonSchemaGenerateOptions) =>
  run(input, options).diagnostics.map((d) => d.code);

function accepts(schemaText: string, data: string): boolean {
  const outcome = validateJsonSchema(schemaText, data);
  if (!outcome.ok) throw new Error(JSON.stringify(outcome.problems));
  return outcome.report.valid;
}

describe('json-schema-generate engine', () => {
  it('describes an object', () => {
    expect(schema({ id: 1, price: 1.5, name: 'x', tags: ['a'], ok: true, none: null })).toEqual({
      type: 'object',
      properties: {
        id: { type: 'integer' },
        price: { type: 'number' },
        name: { type: 'string' },
        tags: { type: 'array', items: { type: 'string' } },
        ok: { type: 'boolean' },
        none: { type: 'null' },
      },
      required: ['id', 'price', 'name', 'tags', 'ok', 'none'],
    });
  });

  it('merges the items of a list, in any order', () => {
    const items = [{ a: 1, b: 'x' }, { a: 2.5 }, { a: 3, b: null, c: [1, 'y'] }];
    const expected = {
      type: 'object',
      properties: {
        a: { type: 'number' },
        b: { type: ['string', 'null'] },
        c: { type: 'array', items: { type: ['string', 'integer'] } },
      },
      required: ['a'],
    };
    expect(schema(items)).toEqual({ type: 'array', items: expected });
    expect(schema([...items].reverse())).toEqual({ type: 'array', items: expected });
    expect(schema(items, { samples: true })).toEqual(expected);
  });

  it('describes a place that holds both an object and a list', () => {
    expect(schema([{ a: 1 }, [true]])['items']).toEqual({
      type: ['object', 'array'],
      properties: { a: { type: 'integer' } },
      required: ['a'],
      items: { type: 'boolean' },
    });
  });

  it('names a format only when every text has it', () => {
    const format = (...values: string[]) => (schema(values)['items'] as { format?: string }).format;
    expect(format('2026-12-23T10:00:00Z', '2026-12-24T00:00:00+01:00')).toBe('date-time');
    expect(format('2026-12-23')).toBe('date');
    expect(format('2026-02-30')).toBeUndefined();
    expect(format('a@example.com')).toBe('email');
    expect(format('https://example.com/a?b=1')).toBe('uri');
    expect(format('note: call')).toBeUndefined();
    expect(format('mailto:a')).toBeUndefined();
    expect(format('192.168.0.1')).toBe('ipv4');
    expect(format('f81d4fae-7dec-11d0-a765-00a0c91e6bf6')).toBe('uuid');
    expect(format('2026-12-23', 'soon')).toBeUndefined();
    expect(schema(['2026-12-23'], { formats: false })['items']).toEqual({ type: 'string' });
  });

  it('follows the options', () => {
    expect(schema({ a: { b: 1 } }, { required: false, closed: true })).toEqual({
      type: 'object',
      properties: {
        a: {
          type: 'object',
          properties: { b: { type: 'integer' } },
          additionalProperties: false,
        },
      },
      additionalProperties: false,
    });
    expect(run('1', { draft: 'draft-07' }).output).toBe(
      '{\n  "$schema": "http://json-schema.org/draft-07/schema#",\n  "type": "integer"\n}\n',
    );
  });

  it('keeps unusual names, their order, and the last value of a repeated one', () => {
    const { output, diagnostics } = run('{"b":1,"__proto__":2,"1":3,"\\"":4,"b":"x"}');
    expect(output?.match(/^ {4}"(.*)": \{$/gm)).toEqual([
      '    "b": {',
      '    "__proto__": {',
      '    "1": {',
      '    "\\"": {',
    ]);
    expect(output).toContain('"b": {\n      "type": "string"');
    expect(diagnostics.map((d) => d.code)).toEqual(['JSON_DUPLICATE_KEY']);
  });

  it('points out what one sample cannot tell', () => {
    const { diagnostics } = run('{"a":null,\n"b":[],"c":[1,"x"],"d":null}');
    expect(diagnostics.map((d) => [d.code, d.line])).toEqual([
      ['SCHEMA_GEN_ONLY_NULL', 1],
      ['SCHEMA_GEN_EMPTY_LIST', 2],
      ['SCHEMA_GEN_MIXED_TYPES', 2],
    ]);
    expect(diagnostics[0]?.message).toMatch(/^In 2 places/);
    expect(codes('[1, null, 2.5]')).toEqual([]);
    expect(codes('[[], [1]]')).toEqual([]);
  });

  it('refuses what it cannot describe', () => {
    for (const input of ['{"a":1}', '[]'])
      expect(codes(input, { samples: true })).toEqual(['SCHEMA_GEN_NO_SAMPLES']);
    expect(codes('{"a":}')).toEqual(['JSON_UNEXPECTED_CHARACTER']);
    expect(codes('['.repeat(100) + ']'.repeat(100))).toEqual(['INPUT_TOO_DEEP']);
    for (const input of ['', '{"a":}', '[[],null,1,""]', '[1,1,1'])
      for (const code of codes(input)) expect(JSON_SCHEMA_GENERATE_CODES).toContain(code);
  });

  it('makes a schema at the depth limit that the validator can read', () => {
    const depth = GENERATE_MAX_DEPTH;
    const input = `${'{"a":'.repeat(depth)}1${'}'.repeat(depth)}`;
    expect(accepts(run(input).output ?? '', input)).toBe(true);
  });

  it('always accepts its own sample, with every option', () => {
    let seed = 7;
    const random = (n: number) => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return Math.floor((seed / 2147483648) * n);
    };
    const text = ['x', '', '2026-12-23', 'a@b.co', 'http://a.b/c', '10.0.0.1', '\u00e9"\\'];
    const make = (depth: number): string => {
      const kind = random(depth > 4 ? 5 : 8);
      if (kind === 0) return 'null';
      if (kind === 1) return ['true', 'false'][random(2)] ?? '';
      if (kind === 2)
        return ['1', '-2', '1.0', '1.5', '1e400', '12345678901234567890'][random(6)] ?? '';
      if (kind < 5) return JSON.stringify(text[random(text.length)]);
      const size = random(4);
      const parts = Array.from({ length: size }, () => make(depth + 1));
      return kind < 7
        ? `{${parts.map((p) => `"${['a', 'b', 'c', '__proto__'][random(4)]}":${p}`).join()}}`
        : `[${parts.join()}]`;
    };
    for (let i = 0; i < 1500; i++) {
      const input = make(0);
      const options = {
        closed: random(2) === 1,
        required: random(2) === 1,
        formats: random(2) === 1,
        draft: random(2) ? ('draft-07' as const) : ('2020-12' as const),
      };
      const { output } = run(input, options);
      expect(accepts(output ?? '', input), `${input}\n${output}`).toBe(true);
    }
  });
});
