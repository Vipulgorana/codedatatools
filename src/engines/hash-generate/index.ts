import type { Diagnostic, Engine } from '../../workspace/contracts';
import { formatBytes } from '../../workspace/format';
import { firstLoneSurrogateOffset } from '../../workspace/utf8';
import { textLocation } from '../json-shared/location';
import { digest, hmac, type HashAlgorithm } from './digest';

export type HashFormat = 'hex' | 'hex-upper' | 'base64';

/** `all` writes one line per algorithm. */
export type HashChoice = HashAlgorithm | 'all';
export type KeyFormat = 'text' | 'hex' | 'base64';

export interface HashOptions {
  algorithm?: HashChoice;
  format?: HashFormat;
  /** A secret key makes the result an HMAC. */
  key?: string;
  keyFormat?: KeyFormat;
  /** Raw bytes of an uploaded file; replaces the text input. */
  binaryBytes?: Uint8Array;
}

export const HASH_HARD_BYTES = 10 * 1024 * 1024;

export const HASH_ERROR_CODES = [
  'INPUT_INVALID_UNICODE',
  'INPUT_TOO_LARGE',
  'HASH_INVALID_KEY',
] as const;
export const HASH_WARNING_CODES = ['HASH_WEAK_ALGORITHM'] as const;

const LABELS: Record<HashAlgorithm, string> = {
  md5: 'MD5',
  sha1: 'SHA-1',
  sha256: 'SHA-256',
  sha384: 'SHA-384',
  sha512: 'SHA-512',
};

const ALGORITHMS = ['sha256', 'sha384', 'sha512', 'sha1', 'md5'] as const;

/** The bytes of the key, or undefined when it is not valid in its format. */
function readKey(key: string, format: KeyFormat): Uint8Array | undefined {
  if (format === 'text')
    return firstLoneSurrogateOffset(key) < 0 ? new TextEncoder().encode(key) : undefined;
  const compact = key.replace(/\s+/g, '');
  if (format === 'hex') {
    if (!/^(?:[0-9a-f]{2})+$/i.test(compact)) return undefined;
    return Uint8Array.from(compact.match(/../g) ?? [], (pair) => Number.parseInt(pair, 16));
  }
  try {
    const binary = atob(compact.replaceAll('-', '+').replaceAll('_', '/'));
    return Uint8Array.from(binary, (char) => char.charCodeAt(0));
  } catch {
    return undefined;
  }
}

export interface HashRow {
  label: string;
  value: string;
}

function encode(bytes: Uint8Array, format: HashFormat): string {
  if (format === 'base64') return btoa(String.fromCharCode(...bytes));
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return format === 'hex-upper' ? hex.toUpperCase() : hex;
}

/** Hashes UTF-8 text or the raw bytes of an uploaded file. */
export const engine: Engine<HashOptions | undefined> = (input, options) => {
  const opts = options ?? {};
  const algorithm = opts.algorithm ?? 'sha256';

  if (!opts.binaryBytes) {
    const lone = firstLoneSurrogateOffset(input);
    if (lone >= 0) {
      return {
        ok: false,
        diagnostics: [
          {
            severity: 'error',
            code: 'INPUT_INVALID_UNICODE',
            message:
              'The text contains half of a character (an unpaired surrogate), so it cannot be hashed.',
            ...textLocation(input, lone),
          },
        ],
      };
    }
  }
  const bytes = opts.binaryBytes ?? new TextEncoder().encode(input);
  if (bytes.length > HASH_HARD_BYTES) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'INPUT_TOO_LARGE',
          message: `The input is larger than the ${formatBytes(HASH_HARD_BYTES)} limit.`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  const secret = opts.key ?? '';
  const keyFormat = opts.keyFormat ?? 'text';
  const key = secret === '' ? undefined : readKey(secret, keyFormat);
  if (secret !== '' && !key) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'HASH_INVALID_KEY',
          message: `The secret key is not valid ${{ text: 'text', hex: 'hex', base64: 'Base64' }[keyFormat]}. Check the key or its format.`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  const format = opts.format ?? 'hex';
  const calculate = (name: HashAlgorithm) =>
    encode(key ? hmac(name, key, bytes) : digest(name, bytes), format);
  if (algorithm === 'all') {
    const rows: HashRow[] = ALGORITHMS.map((name) => ({
      label: (key ? 'HMAC-' : '') + LABELS[name],
      value: calculate(name),
    }));
    return {
      ok: true,
      output: rows.map(({ label, value }) => `${label}: ${value}`).join('\n'),
      data: rows,
      diagnostics: [],
    };
  }

  const diagnostics: Diagnostic[] = [];
  // The known attacks make two messages with one hash. They do not break an HMAC.
  if (!key && (algorithm === 'md5' || algorithm === 'sha1')) {
    diagnostics.push({
      severity: 'warning',
      code: 'HASH_WEAK_ALGORITHM',
      message: `${LABELS[algorithm]} is broken: different files can be made to share one hash. Use it only to match an existing checksum, not for security.`,
      line: 1,
      column: 1,
      offset: 0,
    });
  }
  return { ok: true, output: calculate(algorithm), diagnostics };
};
