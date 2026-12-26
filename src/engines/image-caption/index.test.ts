import { describe, expect, it } from 'vitest';
import { engine, placeCaptions, wrapText } from '.';

const ctx = { progress: () => undefined };
const width = (line: string) => line.length;

describe('image caption', () => {
  it('breaks between words, and long words inside', () => {
    expect(wrapText('one two three', width, 7)).toEqual(['one two', 'three']);
    expect(wrapText('abcdefgh ij', width, 3)).toEqual(['abc', 'def', 'gh', 'ij']);
    expect(wrapText('   ', width, 3)).toEqual([]);
  });

  it('places blocks at the top, the bottom and where asked', () => {
    const [top, bottom, free] = placeCaptions(
      1000,
      1000,
      [
        { text: 'a', x: 50, y: 0, anchor: 'top' },
        { text: 'b', x: 50, y: 0, anchor: 'bottom' },
        { text: 'c', x: 25, y: 40, anchor: 'middle' },
      ],
      10,
      () => 1,
    );
    expect(top?.lines[0]?.y).toBeCloseTo(30 + 57.5);
    expect(bottom?.lines[0]?.y).toBeCloseTo(970 - 57.5);
    expect(free?.lines[0]).toMatchObject({ x: 250, y: 400 });
  });

  it('makes letters smaller when a long text would cover the picture', () => {
    const [block] = placeCaptions(
      1000,
      300,
      [{ text: 'word '.repeat(60), x: 50, y: 0, anchor: 'top' }],
      20,
      (l) => l.length * 0.5,
    );
    expect(block?.fontSize).toBeLessThan(60);
    expect((block?.lines.length ?? 0) * (block?.fontSize ?? 0) * 1.15).toBeLessThanOrEqual(135);
  });

  it('answers the examples and says what is wrong', () => {
    expect(engine('image=800x600\ntop=hello', undefined, ctx)).toMatchObject({
      output: '1 line with letters about 60 px high',
    });
    expect(engine('image=800x600', undefined, ctx)).toMatchObject({ ok: false });
  });
});
