import { describe, expect, it } from 'vitest';
import { computeWordStats, engine, WORD_COUNT_HARD_BYTES } from './index';

describe('Word Counter', () => {
  it('counts words, graphemes, no-space chars, UTF-8 bytes, lines, paragraphs, sentences, and reading time', () => {
    const sample = 'Hello world! Second sentence here.\n\nThird line.';
    const m = computeWordStats(sample);
    expect(m.words).toBe(7);
    expect(m.graphemes).toBe(sample.length);
    expect(m.charactersNoSpaces).toBe(sample.replace(/\s+/g, '').length);
    expect(m.utf8Bytes).toBe(sample.length);
    expect(m.lines).toBe(3);
    expect(m.paragraphs).toBe(2);
    expect(m.sentencesApprox).toBe(3);
    expect(m.readingTimeSeconds).toBe(Math.ceil((7 / 200) * 60));
    expect(m.wpmAssumption).toBe(200);
  });

  it('counts grapheme clusters accurately for ZWJ emoji sequences and combining diacritics', () => {
    const text = '👨‍👩‍👧‍👦 café e\u0301';
    const m = computeWordStats(text);
    // family emoji (1) + space (1) + cafe (4) + space (1) + e+combining acute (1) = 8 graphemes
    expect(m.graphemes).toBe(8);
    expect(m.charactersNoSpaces).toBe(6);
    expect(m.utf8Bytes).toBeGreaterThan(text.length);
    expect(m.words).toBe(2); // café, é
  });

  it('segments CJK text without spaces accurately into word units', () => {
    const cjk = '日本語の文章テスト。';
    const m = computeWordStats(cjk);
    expect(m.words).toBeGreaterThanOrEqual(3);
    expect(m.graphemes).toBe(10);
    expect(m.charactersNoSpaces).toBe(10);
    expect(m.sentencesApprox).toBe(1);
    expect(m.lines).toBe(1);
    expect(m.paragraphs).toBe(1);
  });

  it('handles empty input and rejects inputs exceeding 10 MiB', () => {
    const empty = computeWordStats('');
    expect(empty.words).toBe(0);
    expect(empty.graphemes).toBe(0);
    expect(empty.lines).toBe(0);
    expect(empty.paragraphs).toBe(0);
    expect(empty.readingTimeLabel).toBe('0 sec');

    const over = engine('a'.repeat(WORD_COUNT_HARD_BYTES + 1), {}, { progress: () => undefined });
    expect(over.ok).toBe(false);
    if (!over.ok) expect(over.diagnostics[0]?.code).toBe('INPUT_TOO_LARGE');
  });

  it('lists the most used words without regard to capitals', () => {
    const m = computeWordStats('The cat and the dog. The CAT\u2019s dog, 2026 2026! cat');
    expect(m.topWords.slice(0, 3)).toEqual([
      { word: 'the', count: 3 },
      { word: 'cat', count: 2 },
      { word: 'dog', count: 2 },
    ]);
    expect(m.topWordsWithoutCommon.map((w) => w.word)).toEqual(['cat', 'dog', "cat's"]);
    const many = computeWordStats(
      Array.from({ length: 30 }, (_, i) => `w${'x'.repeat(i)}`).join(' '),
    );
    expect(many.topWords).toHaveLength(10);
    expect(computeWordStats('').topWords).toEqual([]);
  });
});
