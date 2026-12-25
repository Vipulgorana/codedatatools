import type { Diagnostic, Engine, EngineResult } from '../../workspace/contracts';
import { formatBytes } from '../../workspace/format';
import { utf8ByteLength } from '../../workspace/utf8';
import { hmac } from '../hash-generate/digest';
import { parseJsonAst, serializeCompactJson } from '../json-shared/ast';
import { textLocation } from '../json-shared/location';
import { JSON_SYNTAX_ERROR_CODES, JSON_WARNING_CODES } from '../json-shared/scan';

export type JwtAlgorithm = 'HS256' | 'HS384' | 'HS512';
export interface JwtEncodeOptions {
  algorithm?: JwtAlgorithm;
  secret?: string;
  secretFormat?: 'text' | 'base64';
  keyId?: string;
}

export const JWT_ENCODE_CODES = [
  ...JSON_SYNTAX_ERROR_CODES,
  ...JSON_WARNING_CODES,
  'JWT_NOT_AN_OBJECT',
  'JWT_NO_SECRET',
  'JWT_SECRET_NOT_BASE64',
  'JWT_SHORT_SECRET',
  'JWT_TIME_NOT_SECONDS',
  'JWT_NO_EXPIRY',
  'INPUT_TOO_LARGE',
  'INPUT_TOO_COMPLEX',
] as const;

export const JWT_ENCODE_HARD_BYTES = 256 * 1024;
/** Signs the examples on the page, and is what the page starts with. */
export const EXAMPLE_SECRET = 'an-example-secret-with-32-bytes!';

const HASHES = { HS256: ['sha256', 32], HS384: ['sha384', 48], HS512: ['sha512', 64] } as const;
const base64url = (bytes: Uint8Array) => {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
};

/** Reads Base64 and Base64URL, with or without the = at the end. */
function fromBase64(text: string): Uint8Array<ArrayBuffer> | null {
  const clean = text.trim().replaceAll('-', '+').replaceAll('_', '/').replace(/=+$/, '');
  if (!/^[\w+/]+$/.test(clean) || clean.includes('_') || clean.length % 4 === 1) return null;
  return Uint8Array.from(atob(clean), (c) => c.charCodeAt(0));
}

export const engine: Engine<JwtEncodeOptions | undefined> = (input, options, ctx): EngineResult => {
  const algorithm: JwtAlgorithm = options?.algorithm ?? 'HS256';
  const [hash, size] = HASHES[algorithm];
  const note = (
    severity: Diagnostic['severity'],
    code: (typeof JWT_ENCODE_CODES)[number],
    message: string,
    offset = 0,
  ): Diagnostic => ({ severity, code, message, ...textLocation(input, offset) });
  const fail = (d: Diagnostic): EngineResult => ({ ok: false, diagnostics: [d] });

  if (utf8ByteLength(input) > JWT_ENCODE_HARD_BYTES)
    return fail(
      note(
        'error',
        'INPUT_TOO_LARGE',
        `The payload is larger than ${formatBytes(JWT_ENCODE_HARD_BYTES)}.`,
      ),
    );
  const parsed = parseJsonAst(input, { maxDepth: 100, maxNodes: 50_000 }, ctx);
  if (!parsed.ok) return parsed;
  const { root } = parsed;
  if (root.kind !== 'object')
    return fail(
      note(
        'error',
        'JWT_NOT_AN_OBJECT',
        'The payload of a JWT is a JSON object, as in {"sub": "42"}.',
        root.offset,
      ),
    );
  const secret = options ? (options.secret ?? '') : EXAMPLE_SECRET;
  if (secret === '')
    return fail(
      note('error', 'JWT_NO_SECRET', 'Enter a secret in the settings to sign the token.'),
    );
  let key = new TextEncoder().encode(secret);
  if (options?.secretFormat === 'base64') {
    const decoded = fromBase64(secret);
    if (!decoded)
      return fail(
        note(
          'error',
          'JWT_SECRET_NOT_BASE64',
          'The secret is not Base64. Set Secret is to Text if it should be used as it is.',
        ),
      );
    key = decoded;
  }

  const diagnostics = [...parsed.diagnostics];
  if (key.length < size)
    diagnostics.push(
      note(
        'warning',
        'JWT_SHORT_SECRET',
        `The secret has ${key.length} bytes. ${algorithm} asks for at least ${size} (RFC 7518, section 3.2), and some libraries refuse a shorter one.`,
      ),
    );
  let expires = false;
  for (const { key: claim, value } of root.members) {
    if (!['exp', 'iat', 'nbf'].includes(claim)) continue;
    if (claim === 'exp') expires = true;
    const seconds = value.kind === 'number' ? Number(value.raw) : Number.NaN;
    if (Number.isNaN(seconds) || seconds > 1e11)
      diagnostics.push(
        note(
          'warning',
          'JWT_TIME_NOT_SECONDS',
          Number.isNaN(seconds)
            ? `${claim} has to be a number: the seconds since 1970.`
            : `${claim} looks like milliseconds. JWT counts seconds, so divide it by 1,000.`,
          value.offset,
        ),
      );
  }
  if (!expires)
    diagnostics.push(
      note('info', 'JWT_NO_EXPIRY', 'There is no exp claim, so this token never expires.'),
    );

  const keyId = options?.keyId?.trim();
  const header = JSON.stringify({ alg: algorithm, typ: 'JWT', ...(keyId && { kid: keyId }) });
  const encoder = new TextEncoder();
  const signed = [header, serializeCompactJson(root)]
    .map((part) => base64url(encoder.encode(part)))
    .join('.');
  const signature = hmac(hash, key, encoder.encode(signed));
  return { ok: true, output: `${signed}.${base64url(signature)}`, diagnostics };
};
