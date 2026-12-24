import { describe, expect, it } from 'vitest';
import { engine, generateLorem, LOREM_MAX, PASSAGE, type LoremOptions } from './index';

const make = (options: Partial<LoremOptions>) => {
  const result = generateLorem({
    unit: 'paragraphs',
    count: 3,
    startWithLorem: true,
    html: false,
    ...options,
  });
  if (!result.ok) throw new Error(result.message);
  return result;
};
const KNOWN = new Set(PASSAGE.toLowerCase().match(/[a-z]+/g));
const wordsOf = (text: string) => text.toLowerCase().match(/[a-z]+/g) ?? [];

describe('generateLorem', () => {
  it.each(Object.entries(LOREM_MAX))('makes exactly the number of %s asked for', (unit, max) => {
    for (const count of [1, 2, 7, max]) {
      const { items, words } = make({ unit, count });
      expect(words).toBe(wordsOf(items.join(' ')).length);
      if (unit === 'words') expect(words).toBe(count);
      else expect(items).toHaveLength(count);
    }
  });

  it('writes sentences: a capital, a full stop, only words of the passage, no word twice in a row', () => {
    for (const item of make({ unit: 'sentences', count: 500 }).items) {
      expect(item).toMatch(/^[A-Z][a-z]*(?:,? [a-z]+)+\.$/);
      const words = wordsOf(item);
      expect(words.length).toBeGreaterThanOrEqual(6);
      expect(words.length).toBeLessThanOrEqual(14);
      expect(words.every((w) => KNOWN.has(w))).toBe(true);
      expect(words.some((w, i) => w === words[i + 1])).toBe(false);
    }
  });

  it('starts with the traditional words once, or not at all', () => {
    const { items } = make({ count: 5 });
    expect(items[0]).toMatch(/^Lorem ipsum dolor,? sit,? amet/);
    expect(items.slice(1).some((p) => p.startsWith('Lorem ipsum dolor sit amet'))).toBe(false);
    expect(make({ unit: 'words', count: 3 }).items).toEqual(['Lorem ipsum dolor']);
    const starts = Array.from({ length: 40 }, () =>
      make({ count: 1, startWithLorem: false }).items[0]?.split(' ').slice(0, 5).join(' '),
    );
    expect(new Set(starts).size).toBeGreaterThan(1);
  });

  it('wraps each item in a paragraph tag and counts the text only', () => {
    const { items, characters } = make({ unit: 'words', count: 2, html: true });
    expect(items).toEqual(['<p>Lorem ipsum</p>']);
    expect(characters).toBe(11);
  });

  it('refuses counts and units outside the limits', () => {
    for (const count of [0, -1, 1.5, Number.NaN, 101])
      expect(
        generateLorem({ unit: 'paragraphs', count, startWithLorem: true, html: false }),
      ).toMatchObject({ ok: false, code: 'LOREM_INVALID_COUNT' });
    for (const unit of ['pages', 'constructor'])
      expect(generateLorem({ unit, count: 1, startWithLorem: true, html: false })).toMatchObject({
        ok: false,
        code: 'LOREM_INVALID_UNIT',
      });
  });
});

it('gives the same example on every build', () => {
  const run = () => engine('unit=sentences count=2', undefined, { progress: () => undefined });
  expect(run().output).toBe(run().output);
  expect(run().output?.split('\n\n')).toHaveLength(2);
});
