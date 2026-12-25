import { describe, expect, it } from 'vitest';
import {
  engine,
  parseSets,
  regionLabel,
  regionsFromLists,
  regionsFromNumbers,
  vennResult,
  type VennOptions,
  type VennResult,
} from './index';

const run = (input: string, options?: VennOptions) => {
  const r = engine(input, options, { progress: () => undefined });
  if (r instanceof Promise) throw new Error('unexpected promise');
  return { ...r, codes: r.diagnostics.map((d) => d.code), venn: r.data as VennResult };
};

describe('venn-diagram', () => {
  it('reads blocks and sorts items into the parts', () => {
    expect(parseSets('\uFEFFA:\r\n x  y \r\nz\r\n\r\n\r\nB\nz')).toEqual([
      { name: 'A', items: ['x y', 'z'] },
      { name: 'B', items: ['z'] },
    ]);
    expect(run('A\nx\nshared\n\nB\ny\nShared').output).toBe(
      'Only A (1):\nx\n\nOnly B (1):\ny\n\nA and B (1):\nshared',
    );
    expect(run('A\nx\n\nB\nX', { ignoreCase: false }).output).toContain('A and B (0):');
  });
  it('knows all seven parts of three circles', () => {
    const names = ['A', 'B', 'C'];
    const of = (...items: string[]) => items;
    const sets = [
      of('a', 'ab', 'ac', 'abc'),
      of('b', 'ab', 'bc', 'abc'),
      of('c', 'ac', 'bc', 'abc', 'c'),
    ];
    const regions = regionsFromLists(
      sets.map((items, i) => ({ name: names[i] ?? '', items })),
      true,
    );
    expect(regions.map((r) => [r.label, r.items.join()])).toEqual([
      ['Only A', 'a'],
      ['Only B', 'b'],
      ['Only C', 'c'],
      ['A and B, not C', 'ab'],
      ['A and C, not B', 'ac'],
      ['B and C, not A', 'bc'],
      ['A, B and C', 'abc'],
    ]);
    expect(regionLabel(1, ['A', 'B'])).toBe('Only A');
  });
  it('writes every number inside its own part', () => {
    const names = ['A', 'B', 'C'];
    const { result } = vennResult(
      names,
      regionsFromNumbers(names, [11, 12, 13, 14, 15, 16, 17]),
      {},
    );
    const circles = result.tree.children.flatMap((c) =>
      typeof c !== 'string' && c.tag === 'circle' ? [c.attrs] : [],
    );
    for (const region of result.regions) {
      const text = result.tree.children.find(
        (c) => typeof c !== 'string' && c.tag === 'text' && c.children[0] === String(region.count),
      );
      if (!text || typeof text === 'string') throw new Error(region.label);
      const mask = circles.reduce(
        (m, c, i) =>
          Math.hypot(Number(text.attrs.x) - Number(c.cx), Number(text.attrs.y) - 8 - Number(c.cy)) <
          Number(c.r)
            ? m | (1 << i)
            : m,
        0,
      );
      expect(mask, region.label).toBe(region.mask);
    }
  });
  it('shows counts for long lists and says so', () => {
    const list = (from: number) =>
      Array.from({ length: 80 }, (_, i) => `person${from + i}`).join('\n');
    const r = run(`A\n${list(0)}\n\nB\n${list(50)}`);
    expect(r.codes).toEqual(['VENN_ITEMS_HIDDEN']);
    expect(r.venn.svg).toContain('>30<');
    expect(run(`A\n${list(0)}\n\nB\n${list(50)}`, { show: 'items' }).venn.svg).toMatch(
      /\+ \d+ more/,
    );
  });
  it('writes text as text and only real colors', () => {
    const { venn } = run('<b>\nx\n\nB\n<script>', { colors: ['"/><script>', '#112233'] });
    expect(venn.svg).not.toMatch(/<script|<b>/);
    expect(venn.svg).toContain('#112233');
  });
  it('explains what is missing', () => {
    expect(run('A\nx').codes).toEqual(['VENN_NEEDS_TWO']);
    expect(run('A\n\nB\n\nC\n\nD').codes).toEqual(['VENN_TOO_MANY_CIRCLES']);
    expect(run(`A\n${'x\n'.repeat(20_001)}\nB`).codes).toEqual(['VENN_TOO_MANY_ITEMS']);
    expect(run('x'.repeat(1024 * 1024 + 1)).codes).toEqual(['VENN_TOO_LARGE']);
  });
});
