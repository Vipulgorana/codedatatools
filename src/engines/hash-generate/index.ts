import type { Diagnostic, Engine } from '../../workspace/contracts';
import { formatBytes } from '../../workspace/format';
import { firstLoneSurrogateOffset } from '../../workspace/utf8';
import { textLocation } from '../json-shared/location';
import { digest, type HashAlgorithm } from './digest';

export type HashFormat = 'hex' | 'hex-upper' | 'base64';

export interface HashOptions {
  algorithm?: HashAlgorithm;
  format?: HashFormat;
  /** Raw bytes of an uploaded file; replaces the text input. */
  binaryBytes?: Uint8Array;
}

export const HASH_HARD_BYTES = 10 * 1024 * 1024;

export const HASH_ERROR_CODES = ['INPUT_INVALID_UNICODE', 'INPUT_TOO_LARGE'] as const;
export const HASH_WARNING_CODES = ['HASH_WEAK_ALGORITHM'] as const;

const LABELS: Record<HashAlgorithm, string> = {
  md5: 'MD5',
  sha1: 'SHA-1',
  sha256: 'SHA-256',
  sha384: 'SHA-384',
  sha512: 'SHA-512',
};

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
              'Input contains an unpaired UTF-16 surrogate, which has no UTF-8 bytes to hash.',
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
          message: `Input exceeds the ${formatBytes(HASH_HARD_BYTES)} limit.`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  const diagnostics: Diagnostic[] = [];
  if (algorithm === 'md5' || algorithm === 'sha1') {
    diagnostics.push({
      severity: 'warning',
      code: 'HASH_WEAK_ALGORITHM',
      message: `${LABELS[algorithm]} is broken: different files can be made to share one hash. Use it only to match an existing checksum, not for security.`,
      line: 1,
      column: 1,
      offset: 0,
    });
  }
  return { ok: true, output: encode(digest(algorithm, bytes), opts.format ?? 'hex'), diagnostics };
};
