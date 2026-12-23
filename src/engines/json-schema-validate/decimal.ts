/**
 * Exact decimal arithmetic on JSON number text. Values are never converted to floating point, so
 * 0.3 is a multiple of 0.1 and long IDs are compared digit by digit. A huge exponent such as
 * 1e999999999 is never written out.
 */
export interface Decimal {
  negative: boolean;
  /** Significant digits without leading or trailing zeros; empty for zero. */
  digits: string;
  /** The value is `digits` × 10^exponent. */
  exponent: bigint;
}

export function parseDecimal(raw: string): Decimal {
  const m = /^(-?)(\d+)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/.exec(raw);
  if (!m) throw new Error('Not a JSON number.');
  const [, sign, whole = '', fraction = '', exp = '0'] = m;
  const all = (whole + fraction).replace(/^0+/, '');
  let end = all.length;
  while (end > 0 && all.charCodeAt(end - 1) === 48) end--;
  if (end === 0) return { negative: false, digits: '', exponent: 0n };
  return {
    negative: sign === '-',
    digits: all.slice(0, end),
    exponent: BigInt(exp) - BigInt(fraction.length) + BigInt(all.length - end),
  };
}

/** The same text for every spelling of one value: 1, 1.0 and 10e-1 give the same key. */
export function decimalKey(raw: string): string {
  const d = parseDecimal(raw);
  return d.digits === '' ? '0' : `${d.negative ? '-' : ''}${d.digits}e${d.exponent}`;
}

export function isWhole(raw: string): boolean {
  return parseDecimal(raw).exponent >= 0n;
}

export function compareDecimals(a: Decimal, b: Decimal): number {
  if (a.digits === '' || b.digits === '') {
    if (a.digits === b.digits) return 0;
    return a.digits === '' ? (b.negative ? 1 : -1) : a.negative ? -1 : 1;
  }
  if (a.negative !== b.negative) return a.negative ? -1 : 1;
  const sizeA = a.exponent + BigInt(a.digits.length);
  const sizeB = b.exponent + BigInt(b.digits.length);
  const larger = a.negative ? -1 : 1;
  if (sizeA !== sizeB) return sizeA > sizeB ? larger : -larger;
  // The same magnitude: compare digit by digit. A longer text wins only after equal digits.
  if (a.digits === b.digits) return 0;
  return a.digits > b.digits ? larger : -larger;
}

function powerOfTenModulo(exponent: bigint, modulus: bigint): bigint {
  let result = 1n % modulus;
  let base = 10n % modulus;
  for (let e = exponent; e > 0n; e >>= 1n) {
    if (e & 1n) result = (result * base) % modulus;
    base = (base * base) % modulus;
  }
  return result;
}

/** `divisor` must be greater than zero. */
export function isMultipleOf(value: Decimal, divisor: Decimal): boolean {
  if (value.digits === '') return true;
  // The digits have no trailing zero, so a finer value cannot be a multiple of a coarser divisor
  // unless the divisor's own digits divide it, which still leaves a power of ten too many.
  const shift = value.exponent - divisor.exponent;
  if (shift < 0n) return false;
  const modulus = BigInt(divisor.digits);
  return ((BigInt(value.digits) % modulus) * powerOfTenModulo(shift, modulus)) % modulus === 0n;
}
