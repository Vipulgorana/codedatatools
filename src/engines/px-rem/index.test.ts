import { describe, expect, it } from 'vitest';
import { engine, type PxRemData } from './index';

const run = (input: string, root = 16) => engine(input, { root }, { progress: () => undefined });
const values = (input: string, root?: number) =>
  Object.fromEntries(
    ((run(input, root).data as PxRemData).results[0]?.rows ?? []).map((r) => [r.id, r.value]),
  );

describe('px to rem', () => {
  it.each([
    ['24px', '1.5rem', '24px'],
    ['24', '1.5rem', '24px'],
    ['1.5 REM', '1.5rem', '24px'],
    ['.5em', '0.5rem', '8px'],
    ['12pt', '1rem', '16px'],
    ['62.5%', '0.625rem', '10px'],
    ['-10px', '-0.625rem', '-10px'],
    ['1px', '0.0625rem', '1px'],
  ])('%s', (input, rem, px) => expect(values(input)).toMatchObject({ rem, px }));

  it('uses the root size and Tailwind steps', () => {
    expect(values('14px', 10)).toMatchObject({ rem: '1.4rem', percent: '140%' });
    expect(values('36px')['tailwind']).toBe('9');
  });

  it('converts a list and keeps going after a mistake', () => {
    const { results } = run('12px 1rem, 2 em;abc\n20').data as PxRemData;
    expect(results.map((r) => r.error ?? r.px)).toEqual([
      12,
      16,
      32,
      expect.stringContaining('abc'),
      20,
    ]);
  });

  it('explains what is wrong', () => {
    expect(run('  ').diagnostics[0]?.code).toBe('PX_EMPTY_INPUT');
    expect(run('abc').diagnostics[0]?.code).toBe('PX_INVALID_VALUE');
    expect(run('1px', 0).diagnostics[0]?.code).toBe('PX_INVALID_ROOT');
  });
});
