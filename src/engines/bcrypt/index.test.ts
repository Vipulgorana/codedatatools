import { describe, expect, it } from 'vitest';
import { engine, type BcryptData, type BcryptOptions } from './index';

const run = (password: string, options: BcryptOptions) =>
  engine(password, options, { progress: () => undefined });
const matches = (password: string, hash: string) =>
  (run(password, { hash }).data as BcryptData | undefined)?.matches;

describe('bcrypt', () => {
  // From the tests of OpenBSD, jBCrypt and crypt_blowfish.
  it.each([
    ['U*U', '$2a$05$CCCCCCCCCCCCCCCCCCCCC.E5YPO9kmyuRGyh0XouQYb4YMJKvyOeW'],
    ['U*U*', '$2a$05$CCCCCCCCCCCCCCCCCCCCC.VGOzA784oUp/Z0DY336zx7pLYAy0lwK'],
    ['U*U*U', '$2a$05$XXXXXXXXXXXXXXXXXXXXXOAcXxm9kjPGEMsLznoKqmqw7tc8WCx4a'],
    ['a', '$2a$06$m0CrhHm10qJ3lXRY.5zDGO3rS2KdeeWLuGmsfGlMfOxih58VYVfxe'],
    ['abc', '$2a$06$If6bvum7DFjUnE9p2uDeDu0YHzrHM6tf.iqN8.yx.jNN1ILEf7h0i'],
  ])('matches the known hash of %s', (password, hash) => {
    expect(matches(password, hash)).toBe(true);
    expect(matches(`${password}x`, hash)).toBe(false);
    expect(matches(password, hash.replace('$2a$', '$2y$'))).toBe(true);
  });

  it('writes the prefix, cost and salt in front', () => {
    const salt = new Uint8Array(16).fill(7);
    const hash = run('tide', { cost: 4, salt }).output ?? '';
    expect(hash).toMatch(/^\$2b\$04\$[./A-Za-z0-9]{53}$/);
    expect(matches('tide', hash)).toBe(true);
    expect(run('tide', { cost: 4, salt, prefix: '2y' }).output).toBe(hash.replace('$2b', '$2y'));
  });

  it('warns about the bytes that bcrypt ignores', () => {
    const salt = new Uint8Array(16);
    const long = run('ü'.repeat(37), { cost: 4, salt });
    expect(long.diagnostics[0]?.code).toBe('BCRYPT_LONG_PASSWORD');
    expect(long.output).toBe(run('ü'.repeat(36), { cost: 4, salt }).output);
    expect(run('ü'.repeat(36), { cost: 4, salt }).diagnostics).toEqual([]);
  });

  it.each([
    ['', { cost: 4 }, 'BCRYPT_EMPTY_PASSWORD'],
    ['a\0', { cost: 4 }, 'BCRYPT_ZERO_BYTE'],
    ['a', { cost: 4 }, 'BCRYPT_NO_SALT'],
    ['a', { cost: 31, salt: new Uint8Array(16) }, 'BCRYPT_COST'],
    ['a', { hash: '$2b$10$short' }, 'BCRYPT_INVALID_HASH'],
    ['a', { hash: '$2b$31$CCCCCCCCCCCCCCCCCCCCC.E5YPO9kmyuRGyh0XouQYb4YMJKvyOeW' }, 'BCRYPT_COST'],
  ] as const)('refuses %j with %j', (password, options, code) =>
    expect(run(password, options).diagnostics[0]?.code).toBe(code),
  );
});
