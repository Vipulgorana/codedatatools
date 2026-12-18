/**
 * Shared cryptographically unbiased random integer sampler and entropy helpers for generator tools.
 * Uses `crypto.getRandomValues` strictly with rejection sampling (zero modulo bias, never `Math.random`).
 */

export type Uint32Source = () => number;

/** Buffered CSPRNG uint32 generator backed by Web Crypto API. */
export function createCryptoUint32Source(): Uint32Source {
  const buf = new Uint32Array(256);
  let idx = buf.length;
  return () => {
    if (idx >= buf.length) {
      crypto.getRandomValues(buf);
      idx = 0;
    }
    const v = buf[idx] ?? 0;
    idx++;
    return v;
  };
}

/**
 * Uniformly samples an integer in `[0, upperBound)` using rejection sampling so there is zero
 * modulo bias. Rejects any 32-bit unsigned word `>= 2^32 - (2^32 % upperBound)`.
 */
export function randomIntBelow(upperBound: number, nextUint32: Uint32Source): number {
  if (!Number.isInteger(upperBound) || upperBound <= 0 || upperBound > 0x1_0000_0000) {
    throw new RangeError(`upperBound must be an integer in [1, 2^32]; got ${upperBound}.`);
  }
  if (upperBound === 1) return 0;

  const limit = 0x1_0000_0000 - (0x1_0000_0000 % upperBound);
  // Bounded loop solely to satisfy defensive static checks; rejection prob per trial is < 0.5.
  for (let attempts = 0; attempts < 10_000; attempts++) {
    const candidate = nextUint32() >>> 0;
    if (candidate < limit) {
      return candidate % upperBound;
    }
  }
  throw new Error('CSPRNG rejection loop exceeded expected bound.');
}

/** Unbiased Fisher-Yates in-place shuffle using `randomIntBelow`. */
export function shuffleInPlace<T>(items: T[], nextUint32: Uint32Source): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomIntBelow(i + 1, nextUint32);
    const tmp = items[i];
    const swap = items[j];
    if (tmp !== undefined && swap !== undefined) {
      items[i] = swap;
      items[j] = tmp;
    }
  }
  return items;
}

/** Shannon-uniform pool entropy estimate in bits: `length * log2(poolSize)`. */
export function estimatePoolEntropyBits(length: number, poolSize: number): number {
  if (length <= 0 || poolSize <= 1) return 0;
  return length * Math.log2(poolSize);
}

/** Parses simple key=value or JSON parameter examples cleanly for documentation builds. */
export function parseDocConfigInput(input: string): Record<string, string> {
  const trimmed = input.trim();
  if (!trimmed) return {};
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      const out: Record<string, string> = {};
      for (const [k, v] of Object.entries(parsed)) {
        out[k] = String(v);
      }
      return out;
    } catch {
      return {};
    }
  }
  const out: Record<string, string> = {};
  for (const part of trimmed.split(/\s+/)) {
    const eq = part.indexOf('=');
    if (eq > 0) {
      out[part.slice(0, eq)] = part.slice(eq + 1);
    }
  }
  return out;
}
