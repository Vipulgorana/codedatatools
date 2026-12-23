/** Benchmark behind the limits of JSON Schema Validator (docs/TESTING.md). Run: see TESTING.md. */
import { it } from 'vitest';
import { validateJsonSchema } from '../../src/engines/json-schema-validate';

const schema = JSON.stringify({
  type: 'array',
  items: {
    type: 'object',
    required: ['id', 'email', 'status', 'lines'],
    properties: {
      id: { type: 'integer', minimum: 1 },
      email: { type: 'string', format: 'email' },
      status: { enum: ['open', 'paid', 'void'] },
      created: { type: 'string', format: 'date-time' },
      lines: { type: 'array', items: { $ref: '#/$defs/line' } },
    },
    additionalProperties: false,
  },
  $defs: {
    line: {
      type: 'object',
      properties: {
        sku: { type: 'string', pattern: '^[A-Z]+-\\d+$' },
        price: { multipleOf: 0.01 },
      },
      required: ['sku'],
    },
  },
});
const record = (i: number, valid: boolean) => ({
  id: valid ? i + 1 : 0,
  email: `user${i}@example.com`,
  status: 'paid',
  created: '2026-01-05T10:00:00Z',
  lines: [
    { sku: `LAMP-${i}`, price: 19.99 },
    { sku: `CABLE-${i}`, price: 4.5 },
  ],
});

it('JSON Schema Validator', () => {
  const size = JSON.stringify(record(100_000, true)).length + 1;
  for (const mib of [0.125, 1, 5, 10]) {
    for (const valid of [true, false]) {
      const rows = Math.floor((mib * 2 ** 20) / size);
      const data = JSON.stringify(Array.from({ length: rows }, (_, i) => record(i, valid)));
      const times = Array.from({ length: 5 }, () => {
        const start = performance.now();
        const outcome = validateJsonSchema(schema, data);
        if (outcome.ok && outcome.report.valid !== valid) throw new Error('Wrong result.');
        return [performance.now() - start, outcome.ok] as const;
      }).sort((a, b) => a[0] - b[0]);
      console.log(
        `${(data.length / 2 ** 20).toFixed(2)} MiB ${valid ? 'valid' : 'invalid'}: ${times[2]?.[0].toFixed(0)} ms, checked: ${times[2]?.[1]}`,
      );
    }
  }
}, 120_000);
