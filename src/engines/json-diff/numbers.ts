/**
 * Exact canonical string representation of a finite JSON decimal number (no float rounding!) so
 * `1.00`, `1e0`, `1` compare equal in numeric-value mode while `90071992547409931234` and
 * `90071992547409920000` still compare accurately.
 */
export function canonicalNumericKey(raw: string): string {
  let s = raw;
  const negative = s.startsWith('-');
  if (negative) s = s.slice(1);
  const expIdx = s.search(/[eE]/);
  let exp = 0n;
  let mantissa = s;
  if (expIdx >= 0) {
    exp = BigInt(s.slice(expIdx + 1));
    mantissa = s.slice(0, expIdx);
  }
  const dotIdx = mantissa.indexOf('.');
  const digits = dotIdx >= 0 ? mantissa.slice(0, dotIdx) + mantissa.slice(dotIdx + 1) : mantissa;
  const fracLen = dotIdx >= 0 ? mantissa.length - dotIdx - 1 : 0;
  const shift = exp - BigInt(fracLen);

  const withoutLeading = digits.replace(/^0+/, '');
  const trimmed = withoutLeading.replace(/0+$/, '');
  if (trimmed.length === 0) return '0'; // -0 == 0 numerically
  const trailingZerosTrimmed = withoutLeading.length - trimmed.length;
  const scale = shift + BigInt(trailingZerosTrimmed + trimmed.length);
  return `${negative ? '-' : ''}${trimmed}e${scale.toString()}`;
}

export function numbersEqual(a: string, b: string, mode: 'exact-text' | 'numeric-value'): boolean {
  if (a === b) return true;
  if (mode === 'exact-text') return false;
  return canonicalNumericKey(a) === canonicalNumericKey(b);
}
