import { describe, expect, it } from 'vitest';
import { createHmac } from 'node:crypto';
import { engine, type JwtEncodeOptions } from './index';

const run = (payload: string, options: JwtEncodeOptions) =>
  engine(payload, options, { progress: () => undefined });
const codes = (payload: string, options: JwtEncodeOptions) =>
  run(payload, options).diagnostics.map((d) => d.code);
const LONG = 's3cret-'.repeat(12);

describe('JWT encoder', () => {
  it('gives the well-known token from jwt.io', () => {
    expect(
      run('{"sub": "1234567890", "name": "John Doe", "iat": 1516239022}', {
        secret: 'your-256-bit-secret',
      }).output,
    ).toBe(
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
    );
  });

  it.each([
    ['HS256', 'sha256'],
    ['HS384', 'sha384'],
    ['HS512', 'sha512'],
  ] as const)('%s has the same signature as Node', (algorithm, hash) => {
    const token = run('{"name":"Zoë","exp":2000000000}', { algorithm, secret: LONG }).output ?? '';
    const [header = '', payload = '', signature] = token.split('.');
    expect(JSON.parse(Buffer.from(header, 'base64url').toString())).toEqual({
      alg: algorithm,
      typ: 'JWT',
    });
    expect(Buffer.from(payload, 'base64url').toString()).toBe('{"name":"Zoë","exp":2000000000}');
    expect(signature).toBe(
      createHmac(hash, LONG).update(`${header}.${payload}`).digest('base64url'),
    );
  });

  it('decodes a Base64 secret in both alphabets, and adds a key ID', () => {
    const bytes = Buffer.from([251, 255, 190, ...Array.from({ length: 30 }, (_, i) => i)]);
    const plain = run('{"exp":1}', { secret: bytes.toString('base64'), secretFormat: 'base64' });
    const url = run('{"exp":1}', { secret: bytes.toString('base64url'), secretFormat: 'base64' });
    expect(plain.output).toBe(url.output);
    const [header = '', payload = '', signature] = (plain.output ?? '').split('.');
    expect(signature).toBe(
      createHmac('sha256', bytes).update(`${header}.${payload}`).digest('base64url'),
    );
    const named = run('{}', { secret: LONG, keyId: ' k1 ' }).output ?? '';
    expect(Buffer.from(named.split('.')[0] ?? '', 'base64url').toString()).toContain('"kid":"k1"');
  });

  it('explains what is wrong', () => {
    expect(codes('{}', {})).toEqual(['JWT_NO_SECRET']);
    expect(codes('[]', { secret: LONG })).toEqual(['JWT_NOT_AN_OBJECT']);
    expect(codes('{}', { secret: 'a_b*', secretFormat: 'base64' })).toEqual([
      'JWT_SECRET_NOT_BASE64',
    ]);
    expect(codes('{"exp":1}', { secret: 'short' })).toEqual(['JWT_SHORT_SECRET']);
    expect(codes('{"exp":1767229200000,"iat":"now"}', { secret: LONG })).toEqual([
      'JWT_TIME_NOT_SECONDS',
      'JWT_TIME_NOT_SECONDS',
    ]);
    expect(codes('{}', { secret: LONG })).toEqual(['JWT_NO_EXPIRY']);
    expect(codes(`{"a":"${'x'.repeat(300_000)}"}`, { secret: LONG })).toEqual(['INPUT_TOO_LARGE']);
  });
});
