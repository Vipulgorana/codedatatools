import type { Engine, EngineResult } from '../../workspace/contracts';
import { readUuid } from '../uuid-generate/read';

export const UUID_DECODE_CODES = ['ID_UNKNOWN'] as const;

export interface IdReading {
  kind: 'UUID' | 'ULID';
  rows: { label: string; value: string }[];
}

/** Crockford's alphabet: no I, L, O or U. */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** A ULID is 10 characters of Unix time in milliseconds, then 16 random ones. */
export function readUlid(input: string): IdReading | undefined {
  const text = input.trim().toUpperCase();
  // The first character holds only 3 bits, so anything above 7 does not fit in 128 bits.
  if (!/^[0-7][0-9A-HJKMNP-TV-Z]{25}$/.test(text)) return undefined;
  const number = Array.from(text).reduce((all, c) => all * 32n + BigInt(ALPHABET.indexOf(c)), 0n);
  const hex = number.toString(16).padStart(32, '0');
  return {
    kind: 'ULID',
    rows: [
      { label: 'Kind', value: 'ULID' },
      { label: 'Created (UTC)', value: new Date(Number(number >> 80n)).toISOString() },
      { label: 'Random part', value: text.slice(10) },
      {
        label: 'Same value as a UUID',
        value: hex.replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-'),
      },
    ],
  };
}

export function readId(input: string): IdReading | undefined {
  const uuid = readUuid(input);
  if (!uuid) return readUlid(input);
  return {
    kind: 'UUID',
    rows: [
      { label: 'Version', value: uuid.version },
      { label: 'Variant', value: uuid.variant },
      ...(uuid.created ? [{ label: 'Created (UTC)', value: uuid.created }] : []),
      ...uuid.details,
      { label: 'Standard form', value: uuid.uuid },
    ],
  };
}

export const engine: Engine = (input): EngineResult => {
  const reading = readId(input);
  if (!reading)
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'ID_UNKNOWN',
          message: 'This is neither a UUID (32 hexadecimal digits) nor a ULID (26 characters).',
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  return {
    ok: true,
    output: reading.rows.map((r) => `${r.label}: ${r.value}`).join('\n'),
    data: reading,
    diagnostics: [],
  };
};
