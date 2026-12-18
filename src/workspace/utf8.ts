/**
 * Exact UTF-8 byte length of a JS string without allocating an encoded copy. Matches
 * TextEncoder: well-formed pairs = 4 bytes; lone surrogates encode as U+FFFD (3 bytes).
 * Verified against TextEncoder on seeded random strings (tests/unit/workspace-utf8-files.test.ts).
 */
export function utf8ByteLength(s: string): number {
  // Fast ASCII path avoids a per-code-unit JS loop on multi-megabyte inputs; surrogates fall through.
  // eslint-disable-next-line no-control-regex
  if (!/[^\x00-\x7f]/.test(s)) return s.length;
  let bytes = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x80) bytes += 1;
    else if (c < 0x800) bytes += 2;
    else if (c >= 0xd800 && c <= 0xdbff) {
      const next = s.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        bytes += 4;
        i++;
      } else bytes += 3;
    } else bytes += 3; // BMP (incl. lone low surrogates → U+FFFD)
  }
  return bytes;
}

/** Returns UTF-16 offset of the first unpaired surrogate, or -1 when valid UTF-16. */
export function firstLoneSurrogateOffset(input: string): number {
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = input.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        i++;
      } else {
        return i;
      }
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      return i;
    }
  }
  return -1;
}
