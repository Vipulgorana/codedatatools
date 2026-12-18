import type { Engine, EngineContext, EngineResult } from '../../workspace/contracts';
import { parseDocConfigInput } from '../random-shared';

export type UuidVersion = 'v4' | 'v7';

export interface UuidOptions {
  version?: UuidVersion;
  count?: number;
  uppercase?: boolean;
  hyphens?: boolean;
}

export const UUID_MAX_COUNT = 1_000;

function formatUuidBytes(bytes: Uint8Array, uppercase: boolean, hyphens: boolean): string {
  let hex = '';
  for (let i = 0; i < 16; i++) {
    hex += (bytes[i] ?? 0).toString(16).padStart(2, '0');
  }
  if (uppercase) hex = hex.toUpperCase();
  if (!hyphens) return hex;
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

function generateUuidV4Bytes(): Uint8Array {
  // Prefer platform crypto.randomUUID() for v4 when available cleanly; parse back to 16 bytes for consistent formatting.
  if (typeof crypto.randomUUID === 'function') {
    const canonical = crypto.randomUUID().replace(/-/g, '');
    const out = new Uint8Array(16);
    for (let i = 0; i < 16; i++) {
      out[i] = Number.parseInt(canonical.slice(i * 2, i * 2 + 2), 16);
    }
    return out;
  }
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  return bytes;
}

/**
 * Generates a batch of RFC 9562 UUID v7 identifiers with a monotonic 12-bit `rand_a` sequence
 * counter within the batch so strict lexicographic ordering is preserved even when generated in
 * tight sub-millisecond loops.
 */
export function generateUuidBatch(
  options: UuidOptions = {},
  clockNow: () => number = () => Date.now(),
): { ok: true; items: string[] } | { ok: false; code: string; message: string } {
  const version: UuidVersion = options.version === 'v7' ? 'v7' : 'v4';
  const count = options.count ?? 5;
  const uppercase = options.uppercase === true;
  const hyphens = options.hyphens !== false;

  if (!Number.isInteger(count) || count < 1 || count > UUID_MAX_COUNT) {
    return {
      ok: false,
      code: 'UUID_INVALID_COUNT',
      message: `Count must be an integer between 1 and ${UUID_MAX_COUNT}.`,
    };
  }

  const items: string[] = [];

  if (version === 'v4') {
    for (let i = 0; i < count; i++) {
      if (hyphens && !uppercase && typeof crypto.randomUUID === 'function') {
        items.push(crypto.randomUUID());
      } else {
        items.push(formatUuidBytes(generateUuidV4Bytes(), uppercase, hyphens));
      }
    }
    return { ok: true, items };
  }

  // RFC 9562 §5.7 UUID v7 with 48-bit unix_ts_ms + 4-bit version (7) + 12-bit monotonic seq + 2-bit variant (10) + 62-bit rand_b
  let lastMs = -1;
  let seq = 0;
  const seed = new Uint16Array(1);
  const randB = new Uint8Array(8);

  for (let i = 0; i < count; i++) {
    const ms = clockNow();
    if (ms > lastMs) {
      lastMs = ms;
      crypto.getRandomValues(seed);
      seq = (seed[0] ?? 0) & 0x07ff; // Keep headroom below 4096 inside first ms
    } else {
      seq++;
      if (seq > 0x0fff) {
        lastMs += 1;
        seq = 0;
      }
    }

    const bytes = new Uint8Array(16);
    const ts = BigInt(lastMs);
    bytes[0] = Number((ts >> 40n) & 0xffn);
    bytes[1] = Number((ts >> 32n) & 0xffn);
    bytes[2] = Number((ts >> 24n) & 0xffn);
    bytes[3] = Number((ts >> 16n) & 0xffn);
    bytes[4] = Number((ts >> 8n) & 0xffn);
    bytes[5] = Number(ts & 0xffn);

    // version 7 in high nibble + top 4 bits of 12-bit monotonic seq
    bytes[6] = 0x70 | ((seq >> 8) & 0x0f);
    bytes[7] = seq & 0xff;

    crypto.getRandomValues(randB);
    // variant 10xx_xxxx
    bytes[8] = ((randB[0] ?? 0) & 0x3f) | 0x80;
    for (let j = 1; j < 8; j++) {
      bytes[8 + j] = randB[j] ?? 0;
    }

    items.push(formatUuidBytes(bytes, uppercase, hyphens));
  }

  return { ok: true, items };
}

export const engine: Engine<UuidOptions | undefined> = (
  input: string,
  options?: UuidOptions,
  ctx?: EngineContext,
): EngineResult => {
  const docCfg = parseDocConfigInput(input);
  const resolved: UuidOptions = {
    version: options?.version ?? (docCfg['version'] === 'v7' ? 'v7' : 'v4'),
    count: options?.count ?? (docCfg['count'] ? Number(docCfg['count']) : 5),
    uppercase: options?.uppercase ?? docCfg['uppercase'] === 'true',
    hyphens: options?.hyphens ?? docCfg['hyphens'] !== 'false',
  };
  const result = generateUuidBatch(resolved);
  ctx?.progress(1, 1);
  if (!result.ok) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: result.code,
          message: result.message,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }
  return {
    ok: true,
    output: result.items.join('\n'),
    data: { items: result.items },
    diagnostics: [],
  };
};
