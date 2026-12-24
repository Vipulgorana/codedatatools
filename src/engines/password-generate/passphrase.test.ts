import { expect, it } from 'vitest';
import { generatePassphrases } from './passphrase';
import { PASSPHRASE_WORDS } from './words';

const make = (options?: Parameters<typeof generatePassphrases>[0]) => {
  const result = generatePassphrases(options);
  if (!result.ok) throw new Error(result.message);
  return result;
};

it('has the full list, without repeats', () => {
  expect(PASSPHRASE_WORDS).toHaveLength(6 ** 5);
  expect(new Set(PASSPHRASE_WORDS).size).toBe(6 ** 5);
  expect(PASSPHRASE_WORDS.every((w) => /^[a-z][a-z-]*[a-z]$/.test(w))).toBe(true);
});

it('picks words from the list and reports the entropy', () => {
  const { items, entropyBits } = make({ words: 6, count: 20, separator: ' ' });
  expect(items).toHaveLength(20);
  expect(new Set(items).size).toBe(20);
  const list = new Set(PASSPHRASE_WORDS);
  for (const item of items) {
    const words = item.split(' ');
    expect(words).toHaveLength(6);
    expect(words.every((w) => list.has(w))).toBe(true);
  }
  expect(entropyBits).toBeCloseTo(77.5, 1);
});

it('can reach the first and the last word', () => {
  const first = generatePassphrases({ words: 3, count: 1 }, () => 0);
  expect(first.ok && first.items[0]).toBe('abacus-abacus-abacus');
  const last = generatePassphrases({ words: 3, count: 1 }, () => 7775);
  expect(last.ok && last.items[0]).toBe('zoom-zoom-zoom');
});

it('adds capitals and exactly one digit', () => {
  const { items } = make({
    words: 4,
    count: 50,
    separator: '.',
    capitalize: true,
    addNumber: true,
  });
  for (const item of items) {
    expect(item.split('.').every((w) => /^[A-Z]/.test(w))).toBe(true);
    expect(item.match(/\d/g)).toHaveLength(1);
    expect(item).not.toMatch(/\d[a-z]/);
  }
});

it.each([{ words: 2 }, { words: 13 }, { words: 4.5 }, { count: 0 }, { count: 1001 }])(
  'refuses %j',
  (options) => {
    expect(generatePassphrases(options).ok).toBe(false);
  },
);
