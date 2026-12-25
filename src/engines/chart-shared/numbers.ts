/** Numbers as people write them in tables: 1,234.50, 1.234,50, $12, 45 %, (300), 1 234. */

export interface NumberStyle {
  decimal: '.' | ',';
  /** Written before and after every value of the column, such as $ or %. */
  prefix: string;
  suffix: string;
}

const CURRENCY = /^[$€£¥₹₩₽₺₪₫₴₦฿]$/;
const SHAPE =
  /^([+-]?)\s*([$€£¥₹₩₽₺₪₫₴₦฿]?)\s*([+-]?)([\d.,'’\u00a0\u202f ]*\d[\d.,]*|[.,]\d+)([eE][+-]?\d+)?\s*([%$€£¥₹₩₽₺₪₫₴₦฿]?)$/;
const EMPTY = /^(?:|-|–|—|n\/?a|null|none|nan|#n\/a|\.\.)$/i;

export const isBlank = (cell: string) => EMPTY.test(cell.trim());

/** Decides once for a column, so that 1.234 and 1.234,5 are read the same way. */
export function numberStyle(cells: readonly string[], separator: string): NumberStyle {
  let comma = false;
  let groups = false;
  let point = false;
  const prefixes = new Set<string>();
  const suffixes = new Set<string>();
  for (const raw of cells) {
    if (isBlank(raw)) continue;
    const m = SHAPE.exec(raw.trim());
    if (!m) continue;
    prefixes.add(m[2] ?? '');
    suffixes.add(m[6] ?? '');
    const digits = m[4] ?? '';
    const lastComma = digits.lastIndexOf(',');
    const lastPoint = digits.lastIndexOf('.');
    if (lastComma >= 0 && lastPoint >= 0) {
      if (lastComma > lastPoint) comma = true;
      else point = true;
    } else if (lastComma >= 0) {
      if (/^[1-9]\d{0,2}(?:,\d{3})+$/.test(digits)) groups = true;
      else if (digits.indexOf(',') === lastComma) comma = true;
    }
  }
  const only = (set: Set<string>) => (set.size === 1 ? ([...set][0] ?? '') : '');
  return {
    // "1,234" alone is a thousand, except in files that use semicolons because of the comma.
    decimal: !point && (comma || (groups && separator === ';')) ? ',' : '.',
    prefix: only(prefixes),
    suffix: only(suffixes),
  };
}

export function readNumber(raw: string, style: Pick<NumberStyle, 'decimal'>): number | null {
  let text = raw.trim();
  if (isBlank(text)) return null;
  // Accounting style: (300) is -300.
  const bracketed = /^\((.*)\)$/.exec(text);
  if (bracketed) text = `-${bracketed[1] ?? ''}`;
  const m = SHAPE.exec(text);
  if (!m || (m[1] && m[3])) return null;
  if (m[2] && m[6] && CURRENCY.test(m[6])) return null;
  let digits = (m[4] ?? '').replace(/['’\u00a0\u202f ]/g, '');
  const group = style.decimal === ',' ? '.' : ',';
  const [whole = '', ...rest] = digits.split(style.decimal);
  if (rest.length > 1 || (rest[0] ?? '').includes(group)) return null;
  if (
    whole.includes(group) &&
    !new RegExp(`^\\d{1,3}(?:\\${group}\\d{2,3})*\\${group}\\d{3}$`).test(whole)
  )
    return null;
  digits = whole.replaceAll(group, '') + (rest.length > 0 ? `.${rest[0]}` : '');
  const value = Number(`${m[1] || m[3] || ''}${digits}${m[5] ?? ''}`);
  return Number.isFinite(value) ? value : null;
}

const ISO =
  /^(\d{4})-(\d{2})(?:-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:[.,](\d{1,9}))?)?\s*(Z|[+-]\d{2}:?\d{2})?)?)?$/i;

/** Milliseconds of an ISO date. A time without a zone is kept as it is written. */
export function readDate(raw: string): number | null {
  const m = ISO.exec(raw.trim());
  if (!m) return null;
  const n = (i: number, fallback = 0) => (m[i] === undefined ? fallback : Number(m[i]));
  const day = n(3, 1);
  const time = Date.UTC(n(1), n(2) - 1, day, n(4), n(5), n(6), Number(`0.${m[7] ?? 0}`) * 1000);
  const back = new Date(Date.UTC(n(1), n(2) - 1, day));
  if (back.getUTCMonth() !== n(2) - 1 || back.getUTCDate() !== day || n(4) > 24 || n(5) > 59)
    return null;
  const zone = /^([+-])(\d{2}):?(\d{2})$/.exec(m[8] ?? '');
  if (!zone) return time;
  return time - (zone[1] === '-' ? -1 : 1) * (Number(zone[2]) * 60 + Number(zone[3])) * 60_000;
}

const formatters = new Map<string, Intl.NumberFormat>();
function format(value: number, decimals: number, compact: boolean): string {
  const key = `${decimals} ${compact}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat('en-US', {
      maximumFractionDigits: decimals,
      ...(compact && { notation: 'compact' }),
    });
    formatters.set(key, f);
  }
  return f.format(value);
}

const signed = (value: number, text: string, style: NumberStyle) =>
  `${value < 0 ? '\u2212' : ''}${style.prefix}${text.replace(/^-/, '')}${style.suffix}`;

/** A value in full, for labels, tooltips and the table. */
export function showValue(value: number, style: NumberStyle): string {
  const size = Math.abs(value);
  if (size !== 0 && (size < 1e-6 || size >= 1e15))
    return signed(value, value.toExponential(3).replace(/\.?0+e/, 'e'), style);
  const decimals = size >= 1000 ? 2 : size >= 1 ? 4 : 8;
  return signed(value, format(value, decimals, false), style);
}

/** Axis labels: round numbers, short from 10,000. */
export function showTick(value: number, step: number, largest: number, style: NumberStyle): string {
  if (largest !== 0 && (largest < 1e-6 || largest >= 1e15))
    return signed(value, value === 0 ? '0' : value.toExponential(1).replace('.0', ''), style);
  const decimals = Math.min(8, Math.max(0, -Math.floor(Math.log10(step) + 1e-9)));
  if (largest < 10_000)
    return signed(
      value,
      format(value, step === 2.5 * 10 ** -decimals ? decimals + 1 : decimals, false),
      style,
    );
  return signed(value, format(value, 2, true), style);
}
