import type { Engine, EngineResult } from '../../workspace/contracts';
import { bcryptRaw, decodeSalt, encodeBase64 } from './blowfish';

export const MIN_COST = 4;
/** Higher costs take more than ten seconds in a browser. */
export const MAX_COST = 15;
export const DEFAULT_COST = 12;

export type BcryptPrefix = '2a' | '2b' | '2y';

export interface BcryptOptions {
  cost?: number;
  /** 16 random bytes. The page takes them from the browser's secure source. */
  salt?: Uint8Array;
  /** The version in front. All three give the same hash; some programs accept only one of them. */
  prefix?: BcryptPrefix;
  /** Checks the password against this hash instead of making a new one. */
  hash?: string;
}
export interface BcryptData {
  hash: string;
  cost: number;
  /** Only when a hash was given. */
  matches?: boolean;
}

export const BCRYPT_CODES = [
  'BCRYPT_EMPTY_PASSWORD',
  'BCRYPT_NO_SALT',
  'BCRYPT_INVALID_HASH',
  'BCRYPT_COST',
  'BCRYPT_LONG_PASSWORD',
  'BCRYPT_ZERO_BYTE',
] as const;

const HASH = /^\$2[abxy]?\$(\d\d)\$([./A-Za-z0-9]{22})([./A-Za-z0-9]{31})$/;

export const engine: Engine<BcryptOptions | undefined> = (input, options, ctx): EngineResult => {
  const at = (
    severity: 'error' | 'warning',
    code: (typeof BCRYPT_CODES)[number],
    message: string,
  ) => ({ severity, code, message, line: 1, column: 1, offset: 0 });
  const fail = (code: (typeof BCRYPT_CODES)[number], message: string): EngineResult => ({
    ok: false,
    diagnostics: [at('error', code, message)],
  });
  // Examples on the page: password=… and hash=…, or cost=… and salt=… as in a hash.
  const example = options
    ? null
    : /^password=(.*) (?:hash=(\S+)|cost=(\d+) salt=([./A-Za-z0-9]{22}))$/.exec(input);
  const password = example?.[1] ?? input;
  const given = (options?.hash ?? example?.[2])?.trim();
  if (password === '') return fail('BCRYPT_EMPTY_PASSWORD', 'Enter a password.');
  if (password.includes('\0'))
    return fail('BCRYPT_ZERO_BYTE', 'bcrypt cannot hash a password with a zero byte in it.');
  let cost = options?.cost ?? Number(example?.[3] ?? DEFAULT_COST);
  let salt = options?.salt ?? (example?.[4] ? decodeSalt(example[4]) : undefined);
  if (given !== undefined) {
    const parts = HASH.exec(given);
    if (!parts)
      return fail(
        'BCRYPT_INVALID_HASH',
        'This is not a bcrypt hash. It has 60 characters and starts with $2a$, $2b$ or $2y$.',
      );
    cost = Number(parts[1]);
    salt = decodeSalt(parts[2] ?? '');
  }
  if (!Number.isInteger(cost) || cost < MIN_COST || cost > MAX_COST)
    return fail(
      'BCRYPT_COST',
      `This page works with a cost from ${MIN_COST} to ${MAX_COST}. Higher costs take too long in a browser.`,
    );
  if (salt?.length !== 16) return fail('BCRYPT_NO_SALT', 'The salt needs 16 random bytes.');

  const bytes = new TextEncoder().encode(password);
  const raw = bcryptRaw(bytes, salt, cost, ctx.progress);
  const hash = `$${options?.prefix ?? '2b'}$${String(cost).padStart(2, '0')}$${encodeBase64(salt)}${encodeBase64(raw)}`;
  const matches = given === undefined ? undefined : hash.slice(-31) === given.slice(-31);
  const data: BcryptData = { hash, cost, ...(matches !== undefined && { matches }) };
  return {
    ok: true,
    output: matches === undefined ? hash : matches ? 'The password matches.' : 'No match.',
    data,
    diagnostics:
      bytes.length > 72
        ? [
            at(
              'warning',
              'BCRYPT_LONG_PASSWORD',
              `The password has ${bytes.length} bytes, and bcrypt reads only the first 72. Anything after them is ignored.`,
            ),
          ]
        : [],
  };
};
