import { describe, expect, it } from 'vitest';
import { engine, gradientValue } from './index';

const ctx = { progress: () => undefined };

const code = (input: string) => engine(input, undefined, ctx).diagnostics[0]?.code;

describe('CSS gradient', () => {
  it('writes each shape and puts the stops in order', () => {
    const stops = [
      { color: '#000000', at: 100 },
      { color: '#ffffff', at: 0 },
    ];
    const base = { angle: 45, stops, vivid: false, repeat: false } as const;
    expect(gradientValue({ ...base, kind: 'linear' })).toBe(
      'linear-gradient(45deg, #ffffff 0%, #000000 100%)',
    );
    expect(gradientValue({ ...base, kind: 'conic', repeat: true })).toContain(
      'repeating-conic-gradient(from 45deg,',
    );
  });
  it('keeps a fallback above the OKLCH line', () => {
    const lines = engine('radial #1d4ed8 #facc15 vivid', undefined, ctx).output?.split('\n');
    expect(lines).toHaveLength(3);
    expect(lines?.[2]).toContain('in oklch');
  });
  it('needs two readable colors', () => {
    expect(code('linear #000000')).toBe('GRADIENT_FEW_COLORS');
    expect(code('linear #000000 nope')).toBe('GRADIENT_INVALID_COLOR');
  });
});
