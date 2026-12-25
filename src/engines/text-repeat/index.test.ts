import { describe, expect, it } from 'vitest';
import { engine } from './index';

const ctx = { progress: () => undefined };

describe('text repeat', () => {
  it('repeats with a separator', () => {
    expect(engine('ab', { times: 3, separator: 'comma' }, ctx).output).toBe('ab, ab, ab');
    expect(engine('ha x 2', undefined, ctx).output).toBe('ha\nha');
  });
  it('limits the result', () => {
    const big = engine('x'.repeat(100), { times: 100_000 }, ctx);
    expect(big.diagnostics[0]?.code).toBe('REPEAT_TOO_LARGE');
    expect(engine('a', { times: 0 }, ctx).diagnostics[0]?.code).toBe('REPEAT_INVALID_COUNT');
  });
});
