import type { Engine, EngineResult } from '../../workspace/contracts';

export const DATA_SIZE_CODES = [
  'SIZE_EMPTY_INPUT',
  'SIZE_INVALID_VALUE',
  'SIZE_UNKNOWN_UNIT',
] as const;
type Code = (typeof DATA_SIZE_CODES)[number];

/** Bits per unit. */
export const UNITS: readonly {
  id: string;
  name: string;
  bits: bigint;
  group: 'decimal' | 'binary' | 'bits';
}[] = [
  { id: 'B', name: 'Bytes', bits: 8n, group: 'decimal' },
  { id: 'kB', name: 'Kilobytes', bits: 8n * 1000n, group: 'decimal' },
  { id: 'MB', name: 'Megabytes', bits: 8n * 1000n ** 2n, group: 'decimal' },
  { id: 'GB', name: 'Gigabytes', bits: 8n * 1000n ** 3n, group: 'decimal' },
  { id: 'TB', name: 'Terabytes', bits: 8n * 1000n ** 4n, group: 'decimal' },
  { id: 'PB', name: 'Petabytes', bits: 8n * 1000n ** 5n, group: 'decimal' },
  { id: 'KiB', name: 'Kibibytes', bits: 8n * 1024n, group: 'binary' },
  { id: 'MiB', name: 'Mebibytes', bits: 8n * 1024n ** 2n, group: 'binary' },
  { id: 'GiB', name: 'Gibibytes', bits: 8n * 1024n ** 3n, group: 'binary' },
  { id: 'TiB', name: 'Tebibytes', bits: 8n * 1024n ** 4n, group: 'binary' },
  { id: 'bit', name: 'Bits', bits: 1n, group: 'bits' },
  { id: 'Mbit', name: 'Megabits', bits: 1000n ** 2n, group: 'bits' },
  { id: 'Gbit', name: 'Gigabits', bits: 1000n ** 3n, group: 'bits' },
];

export interface DataSizeOptions {
  unit?: string;
  /** Megabits per second, for the transfer time. */
  speed?: number;
}
export interface DataSizeData {
  rows: { id: string; label: string; value: string }[];
  /** Under a second, or the time in words. */
  time: string;
}

/** An exact fraction as text, with six digits after the leading zeros. */
function divide(top: bigint, bottom: bigint): string {
  const whole = top / bottom;
  let rest = top % bottom;
  let digits = '';
  let seen = whole > 0n ? 1 : 0;
  for (let i = 0; i < 30 && rest > 0n && (seen === 0 || digits.length < 6 || seen < 8); i++) {
    rest *= 10n;
    const digit = rest / bottom;
    digits += digit;
    rest %= bottom;
    if (seen > 0 || digit > 0n) seen++;
    if (whole > 0n && digits.length >= 6) break;
  }
  const head = whole.toLocaleString('en-US');
  return digits.replace(/0+$/, '') ? `${head}.${digits.replace(/0+$/, '')}` : head;
}

function duration(seconds: number): string {
  if (seconds < 1) return 'under a second';
  const parts: string[] = [];
  let rest = Math.round(seconds);
  for (const [name, size] of [
    ['day', 86_400],
    ['hour', 3600],
    ['minute', 60],
    ['second', 1],
  ] as const) {
    const n = Math.floor(rest / size);
    rest %= size;
    if (n > 0) parts.push(`${n.toLocaleString('en-US')} ${name}${n === 1 ? '' : 's'}`);
    if (parts.length === 2) break;
  }
  return parts.join(' ');
}

const findUnit = (text: string) => {
  const exact = UNITS.find((u) => u.id === text);
  if (exact) return exact;
  const lower = text
    .toLowerCase()
    .replace(/bytes?$/, 'b')
    .replace(/^b$/, 'B');
  // Mb is a megabit, but almost everybody who types mb means megabytes.
  return UNITS.find(
    (u) =>
      u.id.toLowerCase() === lower ||
      u.name.toLowerCase().replace(/s$/, '') === text.toLowerCase().replace(/s$/, ''),
  );
};

export const engine: Engine<DataSizeOptions | undefined> = (input, options): EngineResult => {
  const fail = (code: Code, message: string): EngineResult => ({
    ok: false,
    diagnostics: [{ severity: 'error', code, message, line: 1, column: 1, offset: 0 }],
  });
  const text = input.trim();
  if (text === '') return fail('SIZE_EMPTY_INPUT', 'Enter a size, such as 700 or 4.7 GB.');
  const match = /^([\d,\s]*)(?:\.(\d*))?\s*([a-z]*)$/i.exec(text);
  const whole = match?.[1]?.replace(/[,\s]/g, '') ?? '';
  const fraction = match?.[2] ?? '';
  if (!match || whole + fraction === '' || whole.length > 20 || fraction.length > 20)
    return fail(
      'SIZE_INVALID_VALUE',
      'This is not a size. Write it like 700 or 4.7 GB, with a point for decimals.',
    );
  const unit = findUnit(match[3] ? match[3] : (options?.unit ?? 'MB'));
  if (!unit)
    return fail(
      'SIZE_UNKNOWN_UNIT',
      `${match[3]?.slice(0, 20)} is not a unit on this page. Use B, kB, MB, GB, TB, PB, KiB, MiB, GiB or TiB.`,
    );
  const scale = 10n ** BigInt(fraction.length);
  const top = BigInt(whole + fraction || '0') * unit.bits;
  const rows = UNITS.map((u) => ({
    id: u.id,
    label: `${u.name} (${u.id})`,
    value: `${divide(top, scale * u.bits)} ${u.id}`,
  }));
  const speed = options?.speed ?? 100;
  const seconds = Number(top) / Number(scale) / (speed * 1e6);
  const data: DataSizeData = { rows, time: duration(seconds) };
  return {
    ok: true,
    output: rows.map((row) => `${row.label}: ${row.value.replace(/ \S+$/, '')}`).join('\n'),
    data,
    diagnostics: [],
  };
};
