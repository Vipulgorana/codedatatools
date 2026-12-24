import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { describeMode, engine, parseMode, toLetters, toOctal } from './index';

const ctx = { progress: () => undefined };
const row = (mode: number, id: string) => describeMode(mode).rows.find((r) => r.id === id)?.value;

describe('reading a mode', () => {
  it.each([
    ['755', 0o755],
    [' 0644 ', 0o644],
    ['7', 0o007],
    ['-rw-r--r--', 0o644],
    ['drwxrwxrwt', 0o1777],
    ['rwsr-Sr-T', 0o7744],
    ['-rwxr-xr-x@', 0o755],
    ['u=rwx,go=rx', 0o755],
    ['a=r', 0o444],
    ['=rw', 0o666],
    ['u=rws,g=rs,o=t', 0o7640],
    ['chmod 600 ~/.ssh/id_ed25519', 0o600],
    ['chmod -R u=rwX,go= x', -1],
  ])('%s', (text, mode) => {
    if (mode < 0) expect(() => parseMode(text)).toThrow();
    else expect(toOctal(parseMode(text))).toBe(toOctal(mode));
  });

  it('reads back every mode it writes', () => {
    for (let mode = 0; mode < 0o10000; mode++) {
      expect(parseMode(toLetters(mode))).toBe(mode);
      expect(parseMode(toOctal(mode))).toBe(mode);
      expect(parseMode(row(mode, 'symbolic') ?? '')).toBe(mode);
    }
  });

  it('refuses what has no single answer', () => {
    const code = (text: string) => engine(text, undefined, ctx).diagnostics[0]?.code;
    expect(code('')).toBe('CHMOD_EMPTY_INPUT');
    for (const text of ['888', '77777', 'rwx', 'hello', '7 5 5x'.replaceAll(' ', '')])
      expect(code(text), text).toBe('CHMOD_INVALID_MODE');
    for (const text of ['u+x', '+x', 'go-w', 'a=rX'])
      expect(code(text), text).toBe('CHMOD_RELATIVE_MODE');
  });
});

describe.skipIf(process.platform !== 'linux')('compared with chmod and ls', () => {
  it('agrees on the letters and on the symbolic command', () => {
    const dir = mkdtempSync(join(tmpdir(), 'chmod-'));
    const file = join(dir, 'f');
    try {
      writeFileSync(file, '');
      for (const mode of [0o644, 0o755, 0o4755, 0o2640, 0o1777, 0o6070, 0o7000]) {
        const clauses = /^chmod (\S+)/.exec(row(mode, 'symbolic') ?? '')?.[1] ?? '';
        execFileSync('chmod', ['0', file]);
        execFileSync('chmod', [clauses, file]);
        expect(toOctal(statSync(file).mode & 0o7777), clauses).toBe(toOctal(mode));
        expect(execFileSync('stat', ['-c', '%A', file], { encoding: 'utf8' }).trim().slice(1)).toBe(
          toLetters(mode),
        );
      }
    } finally {
      rmSync(dir, { recursive: true });
    }
  });
});

describe('explaining a mode', () => {
  it('names the rights in words', () => {
    expect(row(0o750, 'owner')).toBe('read, write and execute');
    expect(row(0o750, 'group')).toBe('read and execute');
    expect(row(0o750, 'others')).toBe('nothing');
    expect(row(0o750, 'umask')).toBe('027');
    expect(row(0o644, 'umask')).toBeUndefined();
  });
  it('warns when everyone can write, unless the sticky bit is set', () => {
    expect(describeMode(0o777).notes.join()).toContain('Every user');
    expect(describeMode(0o1777).notes.join()).not.toContain('Every user');
    expect(describeMode(0o755).notes).toEqual([]);
  });
});
