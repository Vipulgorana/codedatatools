/** Made-up records shaped like a JSON sample. The same sample and seed give the same records. */
import type { Diagnostic, Engine } from '../../workspace/contracts';
import { JSON_TYPES_CODES, readModel, words, type FieldType } from '../json-types/model';

export interface MockDataOptions {
  count?: string | number;
  seed?: string | number;
}

export const MAX_RECORDS = 5000;
export const MOCK_DATA_CODES = [...JSON_TYPES_CODES, 'MOCK_BAD_COUNT'] as const;

const FIRST = [
  'Asha',
  'Ben',
  'Carla',
  'Dev',
  'Elena',
  'Farid',
  'Grace',
  'Hiro',
  'Ines',
  'Jonas',
  'Kavya',
  'Liam',
  'Mina',
  'Noor',
  'Omar',
  'Priya',
];
const LAST = [
  'Anders',
  'Bose',
  'Costa',
  'Dubois',
  'Evans',
  'Fischer',
  'Garcia',
  'Haddad',
  'Iyer',
  'Kim',
  'Lopez',
  'Meyer',
  'Novak',
  'Okafor',
  'Rossi',
  'Silva',
];
const CITY = [
  'Pune',
  'Lyon',
  'Austin',
  'Osaka',
  'Porto',
  'Leeds',
  'Nairobi',
  'Quito',
  'Tampere',
  'Cusco',
];
const COUNTRY = [
  'India',
  'France',
  'United States',
  'Japan',
  'Portugal',
  'United Kingdom',
  'Kenya',
  'Ecuador',
  'Finland',
  'Peru',
];
const WORDS = [
  'amber',
  'basil',
  'cedar',
  'delta',
  'ember',
  'fern',
  'granite',
  'harbor',
  'indigo',
  'juniper',
  'kestrel',
  'lagoon',
  'meadow',
  'nickel',
  'orchid',
  'pebble',
];

/** A small repeatable generator (mulberry32). */
function random(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const engine: Engine<MockDataOptions | undefined> = (input, options, ctx) => {
  const count = Number(options?.count ?? 10);
  if (!Number.isInteger(count) || count < 1 || count > MAX_RECORDS)
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'MOCK_BAD_COUNT',
          message: `Ask for 1 to ${MAX_RECORDS.toLocaleString('en-US')} records.`,
          line: 1,
          column: 1,
          offset: 0,
        } satisfies Diagnostic,
      ],
    };
  const read = readModel(input, { dates: true }, ctx);
  if (!read.ok) return read.result;
  const next = random(Number(options?.seed ?? 1) || 1);
  const below = (n: number) => Math.floor(next() * n);
  const pick = <T>(list: readonly T[]) => list[below(list.length)] as T;

  const text = (key: string, row: number, person: [string, string]): string => {
    const parts = words(key).map((w) => w.toLowerCase());
    const has = (...names: string[]) => names.some((n) => parts.includes(n));
    const [first, last] = person;
    if (has('email', 'mail')) return `${first}.${last}${row}@example.com`.toLowerCase();
    if (has('url', 'website', 'link', 'avatar', 'image'))
      return `https://example.com/${pick(WORDS)}/${row}`;
    if (has('uuid', 'guid'))
      return 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => below(16).toString(16));
    if (has('id')) return `${parts.join('-')}-${1000 + row}`;
    if (has('first')) return first;
    if (has('last', 'surname')) return last;
    if (has('name'))
      return has('company', 'product', 'item', 'file')
        ? `${pick(WORDS)} ${pick(WORDS)}`
        : `${first} ${last}`;
    if (has('city')) return pick(CITY);
    if (has('country')) return pick(COUNTRY);
    // Numbers from the range that no real line uses.
    if (has('phone', 'mobile')) return `+1-555-01${String(below(100)).padStart(2, '0')}`;
    if (has('zip', 'pin', 'postcode', 'postal')) return String(10000 + below(89999));
    if (has('date', 'day', 'dob', 'birthday'))
      return new Date(Date.UTC(2020, 0, 1 + below(2000))).toISOString().slice(0, 10);
    if (has('color', 'colour')) return `#${below(0x1000000).toString(16).padStart(6, '0')}`;
    return `${pick(WORDS)} ${pick(WORDS)}`;
  };

  const make = (
    type: FieldType,
    key: string,
    row: number,
    person: [string, string],
    depth: number,
  ): unknown => {
    if (type.nullable && next() < 0.1) return null;
    switch (type.kind) {
      case 'string':
        return text(key, row, person);
      case 'date':
        return new Date(Date.UTC(2020, 0, 1) + below(2000 * 86400) * 1000)
          .toISOString()
          .replace('.000', '');
      case 'int':
      case 'long':
      case 'big':
        return words(key).some((w) => /^id$/i.test(w))
          ? row
          : words(key).some((w) => /^age$/i.test(w))
            ? 18 + below(60)
            : below(1000);
      case 'double':
        return Math.round(next() * 100000) / 100;
      case 'boolean':
        return next() < 0.5;
      case 'list':
        return depth > 6
          ? []
          : Array.from({ length: 1 + below(3) }, () =>
              make(type.item, key, row, person, depth + 1),
            );
      case 'map':
        return depth > 6 || type.item.kind === 'any'
          ? {}
          : Object.fromEntries([[pick(WORDS), make(type.item, key, row, person, depth + 1)]]);
      case 'object':
        if (depth > 8) return {};
        return Object.fromEntries(
          type.shape.fields
            .filter((f) => !f.optional || next() < 0.7)
            .map((f) => [f.key, make(f.type, f.key, row, person, depth + 1)]),
        );
      default:
        return null;
    }
  };

  // A list in the sample means records like its items.
  const item = read.model.root.kind === 'list' ? read.model.root.item : read.model.root;
  const rows: unknown[] = [];
  let size = 0;
  for (let row = 1; row <= count; row++) {
    const record = make({ ...item, nullable: false }, 'item', row, [pick(FIRST), pick(LAST)], 0);
    size += JSON.stringify(record).length;
    if (size > 5_000_000)
      return {
        ok: false,
        diagnostics: [
          {
            severity: 'error',
            code: 'MOCK_BAD_COUNT',
            message: 'The result would be larger than 5 MB. Ask for fewer records.',
            line: 1,
            column: 1,
            offset: 0,
          },
        ],
      };
    rows.push(record);
    if (row % 500 === 0) ctx.progress(row, count);
  }
  return { ok: true, output: `${JSON.stringify(rows, null, 2)}\n`, diagnostics: [] };
};
