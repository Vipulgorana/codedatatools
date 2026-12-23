import { describe, expect, it } from 'vitest';
import { textLocation } from '../json-shared/location';
import { compareDecimals, decimalKey, isMultipleOf, parseDecimal } from './decimal';
import {
  engine,
  locateAll,
  SCHEMA_MAX_DEPTH,
  SCHEMA_MAX_ERRORS,
  validateJsonSchema,
  type JsonSchemaOptions,
} from './index';

const ctx = { progress: () => undefined };
const run = (schema: unknown, data: unknown, options?: JsonSchemaOptions) => {
  const text = (v: unknown) => (typeof v === 'string' ? v : JSON.stringify(v));
  return validateJsonSchema(text(schema), text(data), options, ctx);
};
function reportOf(schema: unknown, data: unknown, options?: JsonSchemaOptions) {
  const outcome = run(schema, data, options);
  if (!outcome.ok) throw new Error(JSON.stringify(outcome.problems));
  return outcome.report;
}
function problemsOf(schema: unknown, data: unknown = 1, options?: JsonSchemaOptions) {
  const outcome = run(schema, data, options);
  if (outcome.ok) throw new Error('Expected the check to be refused.');
  return outcome.problems;
}
const messages = (schema: unknown, data: unknown, options?: JsonSchemaOptions) =>
  reportOf(schema, data, options).errors.map((e) => `${e.path}: ${e.message}`);
const noteCodes = (schema: unknown, data: unknown = 1) =>
  reportOf(schema, data).notes.map((n) => n.code);

describe('error positions', () => {
  const schema = '{\n  "properties": {\n    "a/b": { "items": { "minimum": 5 } }\n  }\n}';
  const data = '{\n  "é🚀": 1, "a/b": [9,\r\n   3]\n}';

  it('gives the path, both positions and the rule of an error', () => {
    const [error, ...rest] = reportOf(schema, data).errors;
    expect(rest).toEqual([]);
    expect(error).toMatchObject({
      path: '$["a/b"][1]',
      keyword: 'minimum',
      message: '3 is less than the minimum of 5.',
      rule: '#/properties/a~1b/items/minimum',
      data: { line: 3, column: 4, offset: data.indexOf('3]') },
      schema: { line: 3, offset: schema.indexOf('"minimum"') },
    });
  });

  it('locates many offsets exactly like the shared single lookup', () => {
    const offsets = [...Array(data.length + 1).keys()].filter(
      // Not in the middle of \r\n or of a surrogate pair, where no token starts.
      (o) => data[o] !== '\n' && !/[\uDC00-\uDFFF]/.test(data[o] ?? ''),
    );
    const found = locateAll(data, [...offsets].reverse());
    for (const o of offsets) expect(found.get(o)).toEqual(textLocation(data, o));
  });

  it('points to a property that is not allowed and suggests the known name', () => {
    const [error] = reportOf(
      { properties: { coupon: {} }, additionalProperties: false },
      '{"cupon":1}',
    ).errors;
    expect(error?.message).toBe('Property "cupon" is not allowed here. Did you mean "coupon"?');
    expect(error?.data.offset).toBe(1);
  });
});

describe('error lists', () => {
  it('reports every error, not only the first', () => {
    const schema = {
      type: 'object',
      required: ['id', 'name'],
      properties: { age: { type: 'integer', minimum: 0 }, tags: { uniqueItems: true } },
    };
    expect(messages(schema, { age: -1.5, tags: ['a', 'b', 'a'] })).toEqual([
      '$: Required property "id" is missing.',
      '$: Required property "name" is missing.',
      '$.age: Expected integer, found number -1.5.',
      '$.age: -1.5 is less than the minimum of 0.',
      '$.tags[2]: Items must be unique, but this one is equal to item 0.',
    ]);
  });

  it('explains why no option of oneOf matched', () => {
    const schema = {
      oneOf: [
        { required: ['card'] },
        { required: ['iban'], properties: { iban: { minLength: 15 } } },
      ],
    };
    const [error] = reportOf(schema, { iban: 'DE12' }).errors;
    expect(error?.message).toBe('Matches none of the 2 options in oneOf.');
    expect(error?.options?.map((o) => [o.rule, o.errors.map((e) => e.message)])).toEqual([
      ['#/oneOf/0', ['Required property "card" is missing.']],
      ['#/oneOf/1', ['Has 4 characters; the minimum is 15.']],
    ]);
  });

  it('names the options when more than one matches', () => {
    expect(messages({ oneOf: [{ type: 'number' }, false, { minimum: 1 }] }, 4)).toEqual([
      '$: Matches 2 of the 3 options in oneOf (numbers 1, 3), but only one may match.',
    ]);
  });

  it('stops listing at the limit and says so', () => {
    const report = reportOf({ items: { type: 'string' } }, Array(SCHEMA_MAX_ERRORS + 50).fill(1));
    expect(report.errors).toHaveLength(SCHEMA_MAX_ERRORS);
    expect(report.truncated).toBe(true);
    expect(report.notes.map((n) => n.code)).toEqual(['SCHEMA_ERRORS_TRUNCATED']);
  });

  it('does not add a second error for properties of a subschema that failed', () => {
    const schema = {
      allOf: [{ properties: { a: { type: 'string' } } }],
      unevaluatedProperties: false,
    };
    expect(messages(schema, { a: 1 })).toEqual(['$.a: Expected string, found integer 1.']);
    expect(messages(schema, { a: 'x', b: 1 })).toEqual([
      '$.b: Property "b" is not allowed here: no part of the schema describes it.',
    ]);
  });
});

describe('exact numbers', () => {
  it('does not round', () => {
    expect(messages('{"multipleOf":0.1}', '0.3')).toEqual([]);
    expect(messages('{"const":9007199254740993}', '9007199254740992')).toHaveLength(1);
    expect(messages('{"maximum":0.1}', '0.10000000000000000001')).toHaveLength(1);
  });

  it('handles huge exponents without writing them out', () => {
    expect(messages('{"type":"integer","multipleOf":7}', '1e999999999')).toHaveLength(1);
    expect(messages('{"multipleOf":8}', '1e999999999')).toEqual([]);
    expect(messages('{"maximum":1e99999999999}', '1e999999999')).toEqual([]);
  });

  it('agrees with integer arithmetic on scaled values', () => {
    for (let a = -60; a <= 60; a += 7) {
      for (let b = -60; b <= 60; b += 5) {
        const [x, y] = [(a / 100).toFixed(2), (b / 100).toFixed(3)];
        const [dx, dy] = [parseDecimal(x), parseDecimal(y)];
        expect(Math.sign(compareDecimals(dx, dy)), `${x} ${y}`).toBe(Math.sign(a - b));
        expect(decimalKey(x) === decimalKey(y)).toBe(a === b);
        if (b > 0) expect(isMultipleOf(dx, dy), `${x} ${y}`).toBe(a % b === 0);
      }
    }
  });
});

describe('versions', () => {
  it('reads $schema, uses 2020-12 without one, and lets the option win', () => {
    const uri = 'http://json-schema.org/draft-07/schema#';
    expect(reportOf({ $schema: uri }, 1)).toMatchObject({
      draft: 'draft-07',
      draftSource: '$schema',
    });
    expect(reportOf({}, 1)).toMatchObject({ draft: '2020-12', draftSource: 'default' });
    expect(reportOf({ $schema: uri }, 1, { draft: '2019-09' })).toMatchObject({
      draft: '2019-09',
      draftSource: 'option',
    });
  });

  it('refuses draft 3 and warns about an unknown version', () => {
    expect(
      problemsOf({ $schema: 'http://json-schema.org/draft-03/schema#' }).map((p) => p.code),
    ).toEqual(['SCHEMA_DRAFT_UNSUPPORTED']);
    expect(noteCodes({ $schema: 'https://example.com/my-schema' })).toEqual([
      'SCHEMA_DRAFT_UNKNOWN',
    ]);
  });
});

describe('mistakes in the schema', () => {
  it.each([
    [{ type: 'strng' }, '"strng" is not a type.'],
    [{ properties: { a: { required: true } } }, 'must be a list of property names, not true.'],
    [{ minLength: -1 }, '"minLength" must be a whole number of 0 or more'],
    [{ properties: [] }, '"properties" must be an object with one schema per name'],
    [{ items: [{}] }, 'Use "prefixItems" for a list.'],
    [{ exclusiveMinimum: true }, 'true and false were only used in draft 4'],
    [{ allOf: [] }, '"allOf" must be a list with at least one schema.'],
    [{ properties: { a: 'string' } }, 'A schema must be an object, true or false, not a string.'],
  ])('%j', (schema, message) => {
    const problems = problemsOf(schema);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatchObject({ code: 'SCHEMA_INVALID', side: 'schema' });
    expect(problems[0]?.message).toContain(message);
  });

  it('lists all of them in the order of the text', () => {
    const problems = problemsOf('{\n"type":"x",\n"minimum":"1"}');
    expect(problems.map((p) => p.line)).toEqual([2, 3]);
  });

  it('refuses a pattern JavaScript cannot read, and warns when it reads one differently', () => {
    expect(problemsOf({ pattern: '(?P<year>\\d+)' })[0]?.code).toBe('SCHEMA_PATTERN_INVALID');
    expect(problemsOf({ patternProperties: { '(': {} } })[0]?.code).toBe('SCHEMA_PATTERN_INVALID');
    expect(noteCodes({ pattern: '^a\\Z' })).toEqual(['SCHEMA_PATTERN_LENIENT']);
    expect(noteCodes({ pattern: '^\\p{Lu}' })).toEqual([]);
  });

  it('warns about misspelled keywords and keywords of another version', () => {
    const notes = reportOf({ minLenght: 3, 'x-internal': true, requierd: ['a'] }, '"a"').notes;
    expect(notes.map((n) => /Did you mean "(\w+)"/.exec(n.message)?.[1])).toEqual([
      'minLength',
      'required',
    ]);
    const old = reportOf(
      { $schema: 'http://json-schema.org/draft-07/schema#', dependentRequired: {} },
      1,
    );
    expect(old.notes[0]?.message).toContain('"dependentRequired" is not a keyword in draft 7');
  });

  it('warns about rules next to $ref only where they are ignored', () => {
    const schema = (uri: string) => ({
      $schema: uri,
      $ref: '#/definitions/a',
      minimum: 5,
      definitions: { a: { type: 'number' } },
    });
    const old = reportOf(schema('http://json-schema.org/draft-07/schema#'), 1);
    expect([old.valid, old.notes.map((n) => n.code)]).toEqual([true, ['SCHEMA_REF_SIBLINGS']]);
    const latest = reportOf(schema('https://json-schema.org/draft/2020-12/schema'), 1);
    expect([latest.valid, latest.notes]).toEqual([false, []]);
  });
});

describe('references', () => {
  it('never loads another file and says what to do', () => {
    const [problem] = problemsOf({ $ref: 'https://example.com/address.json' });
    expect(problem?.code).toBe('SCHEMA_REF_UNRESOLVED');
    expect(problem?.message).toContain('other files are not downloaded');
    const bundled = {
      $ref: 'https://example.com/address.json',
      $defs: { address: { $id: 'https://example.com/address.json', required: ['city'] } },
    };
    expect(messages(bundled, {})).toEqual(['$: Required property "city" is missing.']);
  });

  it('reports a reference that points to nothing', () => {
    expect(problemsOf({ $ref: '#/$defs/adress', $defs: {} })[0]?.message).toBe(
      '"#/$defs/adress" points to nothing in this schema.',
    );
  });

  it('follows recursive schemas and stops endless ones', () => {
    const tree = { properties: { value: { type: 'number' }, next: { $ref: '#' } } };
    expect(messages(tree, { value: 1, next: { next: { value: 'x' } } })).toEqual([
      '$.next.next.value: Expected number, found string "x".',
    ]);
    expect(
      problemsOf({
        $ref: '#/$defs/a',
        $defs: { a: { $ref: '#/$defs/b' }, b: { $ref: '#/$defs/a' } },
      }),
    ).toMatchObject([{ code: 'SCHEMA_REF_LOOP', side: 'schema' }]);
  });
});

describe('formats', () => {
  it('are checked by default and can be turned off', () => {
    const schema = { format: 'date' };
    expect(messages(schema, '"2025-02-29"')).toEqual(['$: "2025-02-29" is not a valid date.']);
    expect(messages(schema, '"2025-02-29"', { formats: false })).toEqual([]);
  });

  it('says once when a format is not known', () => {
    const phone = { format: 'phone' };
    expect(noteCodes({ properties: { a: phone, b: phone } }, {})).toEqual([
      'SCHEMA_FORMAT_UNKNOWN',
    ]);
  });
});

describe('input problems', () => {
  it('names the side and the place of a syntax error, on both sides at once', () => {
    expect(problemsOf('{"type":}', '{"a":1,}')).toMatchObject([
      { code: 'SCHEMA_JSON_INVALID', side: 'schema', column: 9 },
      { code: 'DATA_JSON_INVALID', side: 'data', column: 7 },
    ]);
  });

  it('uses the last of two equal names and warns', () => {
    const report = reportOf({ properties: { a: { const: 2 } } }, '{"a":1,"a":2}');
    expect(report.valid).toBe(true);
    expect(report.notes).toMatchObject([{ code: 'JSON_DUPLICATE_KEY', side: 'data', column: 8 }]);
  });

  it('handles names from Object.prototype like any other', () => {
    expect(messages({ required: ['__proto__', 'constructor'] }, {})).toHaveLength(2);
    const schema = '{"properties":{"__proto__":{"type":"string"}}}';
    expect(messages(schema, '{"__proto__":1}')).toHaveLength(1);
  });

  it('stays within its depth limit', () => {
    const nested = (n: number) => '['.repeat(n) + ']'.repeat(n);
    const schema = { type: 'array', items: { $ref: '#' } };
    expect(reportOf(schema, nested(SCHEMA_MAX_DEPTH)).valid).toBe(true);
    expect(problemsOf(schema, nested(SCHEMA_MAX_DEPTH + 1))[0]?.code).toBe('INPUT_TOO_DEEP');
  });
});

describe('engine', () => {
  const input = (left: unknown, right: unknown) =>
    JSON.stringify({ left: JSON.stringify(left), right: JSON.stringify(right) });

  it('writes a report that can be read without the page', () => {
    const res = engine(input({ required: ['id'] }, {}), undefined, ctx);
    expect(res.output).toBe(
      [
        'Not valid: 1 error.',
        'Version: 2020-12 (the schema names none)',
        '',
        '1. $ (line 1, column 1)',
        '   Required property "id" is missing.',
        '   Rule: #/required',
      ].join('\n'),
    );
  });

  it('refuses a wrong payload and ignores unknown options', () => {
    expect(engine('[]', undefined, ctx).ok).toBe(false);
    expect(engine('null', undefined, ctx).ok).toBe(false);
    const odd = { draft: 'draft-99' } as unknown as JsonSchemaOptions;
    expect(engine(input({}, 1), odd, ctx).output).toContain('Version: 2020-12');
  });
});
