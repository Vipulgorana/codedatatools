/**
 * File input handling. Pure functions over bytes so they are testable without a browser:
 * size is checked BEFORE reading, bytes are validated as strict UTF-8 (RFC 3629 / Unicode
 * Table 3-7) with the offset of the first bad sequence, and a leading BOM is removed.
 */
import { formatBytes } from './format';

export type FileProblem = {
  ok: false;
  code: 'INPUT_TOO_LARGE' | 'INPUT_INVALID_UTF8';
  message: string;
  /** Byte offset of the first invalid sequence (INPUT_INVALID_UTF8 only). */
  offset?: number;
};
export type DecodedFile = { ok: true; text: string; bomRemoved: boolean };

export function checkFileSize(size: number, hardBytes: number): FileProblem | null {
  return size > hardBytes
    ? {
        ok: false,
        code: 'INPUT_TOO_LARGE',
        message: `This file is ${formatBytes(size)}. This tool takes files up to ${formatBytes(hardBytes)}.`,
      }
    : null;
}

const inRange = (b: number | undefined, lo: number, hi: number): boolean =>
  b !== undefined && b >= lo && b <= hi;

/** Returns the offset of the first invalid UTF-8 sequence, or -1 when the bytes are valid. */
export function firstInvalidUtf8Offset(bytes: Uint8Array): number {
  let i = 0;
  while (i < bytes.length) {
    const b = bytes[i] as number;
    if (b <= 0x7f) {
      i += 1;
    } else if (inRange(b, 0xc2, 0xdf)) {
      if (!inRange(bytes[i + 1], 0x80, 0xbf)) return i;
      i += 2;
    } else if (b === 0xe0 || inRange(b, 0xe1, 0xef)) {
      const lo = b === 0xe0 ? 0xa0 : 0x80;
      const hi = b === 0xed ? 0x9f : 0xbf; // exclude UTF-16 surrogates U+D800–DFFF
      if (!inRange(bytes[i + 1], lo, hi) || !inRange(bytes[i + 2], 0x80, 0xbf)) return i;
      i += 3;
    } else if (inRange(b, 0xf0, 0xf4)) {
      const lo = b === 0xf0 ? 0x90 : 0x80;
      const hi = b === 0xf4 ? 0x8f : 0xbf; // exclude > U+10FFFF
      if (
        !inRange(bytes[i + 1], lo, hi) ||
        !inRange(bytes[i + 2], 0x80, 0xbf) ||
        !inRange(bytes[i + 3], 0x80, 0xbf)
      )
        return i;
      i += 4;
    } else {
      return i; // continuation byte as lead, C0/C1, F5–FF
    }
  }
  return -1;
}

export function decodeUtf8(bytes: Uint8Array): DecodedFile | FileProblem {
  try {
    // Native C++ decoder validates UTF-8 and strips a leading BOM in one pass; only locate offset on failure.
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    const bomRemoved = bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;
    return { ok: true, text, bomRemoved };
  } catch {
    const bad = firstInvalidUtf8Offset(bytes);
    const offset = bad >= 0 ? bad : 0;
    return {
      ok: false,
      code: 'INPUT_INVALID_UTF8',
      message: `This file is not valid UTF-8 (first problem at byte ${offset.toLocaleString('en-US')}). This tool reads UTF-8 text only.`,
      offset,
    };
  }
}
