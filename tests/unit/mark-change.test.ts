import { describe, expect, it } from 'vitest';
import { markChange, shownText, type TextPart } from '../../src/workspace/mark-change';

const show = (parts: TextPart[]) => parts.map((p) => (p.mark ? `[${p.text}]` : p.text)).join('');
const both = (a: string, b: string) => {
  const { left, right } = markChange(a, b);
  return [show(left), show(right)];
};

describe('markChange', () => {
  it.each([
    ['"gateway_v1"', '"gateway_v2"', '"gateway_v[1]"', '"gateway_v[2]"'],
    ['"aarav@x.com"', '"aarav.p@x.com"', '"aarav@x.com"', '"aarav[.p]@x.com"'],
    ['0', '1', '[0]', '[1]'],
    ['aa', 'aaa', 'aa', 'aa[a]'],
  ])('marks only what changed between %s and %s', (a, b, left, right) => {
    expect(both(a, b)).toEqual([left, right]);
  });

  it('never cuts an emoji in half', () => {
    expect(both('a😀b', 'a😁b')).toEqual(['a[😀]b', 'a[😁]b']); // same first half
    expect(both('😀', '🨀')).toEqual(['[😀]', '[🨀]']); // same second half
  });

  it('keeps the change in view when a value is very long', () => {
    const same = 'x'.repeat(50_000);
    const [left, right] = both(`${same}1${same}`, `${same}2${same}`);
    expect(left).toContain('x[1]x');
    expect(right).toContain('x[2]x');
    expect(left?.length).toBeLessThan(1_000);
    expect(left).toContain('49,800 more characters');
    expect(shownText('short')).toBe('short');
    expect(shownText(same).length).toBeLessThan(1_000);
  });
});
