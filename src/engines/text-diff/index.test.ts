import { describe, expect, it } from 'vitest';
import {
  compareTexts,
  engine,
  TEXT_DIFF_HARD_BYTES,
  TEXT_DIFF_MAX_CHARS_PER_SIDE,
  type TextDiffData,
} from './index';

function reconstructLeft(data: TextDiffData): string {
  return data.ops
    .filter((op) => op.kind === 'equal' || op.kind === 'delete')
    .map((op) => op.value)
    .join('');
}

function reconstructRight(data: TextDiffData): string {
  return data.ops
    .filter((op) => op.kind === 'equal' || op.kind === 'insert')
    .map((op) => op.value)
    .join('');
}

describe('Text Diff (Myers linear-space engine)', () => {
  it('computes exact line diffs and preserves round-trip sequence reconstruction', () => {
    const left = 'alpha\nbeta\ngamma\ndelta\n';
    const right = 'alpha\nbeta modified\ngamma\nepsilon\n';
    const res = compareTexts(left, right, { granularity: 'line' });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const data = res.data as TextDiffData;
    expect(reconstructLeft(data)).toBe(left);
    expect(reconstructRight(data)).toBe(right);
    expect(data.summary.changed).toBe(2);
    expect(data.summary.unchanged).toBe(2);
    expect(res.output).toContain('- beta\n+ beta modified');
    expect(res.output).toContain('- delta\n+ epsilon');
  });

  it('supports word and character granularity diffs with lossless token reconstruction', () => {
    const left = 'The quick brown fox.';
    const right = 'The fast brown foxes.';

    const wordRes = compareTexts(left, right, { granularity: 'word' });
    expect(wordRes.ok).toBe(true);
    if (wordRes.ok) {
      const data = wordRes.data as TextDiffData;
      expect(reconstructLeft(data)).toBe(left);
      expect(reconstructRight(data)).toBe(right);
      expect(wordRes.output).toContain('{-quick-}{+fast+}');
    }

    const charRes = compareTexts('kitten', 'sitting', { granularity: 'char' });
    expect(charRes.ok).toBe(true);
    if (charRes.ok) {
      const data = charRes.data as TextDiffData;
      expect(reconstructLeft(data)).toBe('kitten');
      expect(reconstructRight(data)).toBe('sitting');
      expect(charRes.output).toContain('{-k-}{+s+}');
    }
  });

  it('honors ignoreWhitespace and ignoreCase while displaying original text', () => {
    const left = '  Hello   World  \nSecond Line';
    const right = 'hello world\nsecond line';

    const strict = compareTexts(left, right);
    expect(strict.ok).toBe(true);
    if (strict.ok) {
      const sData = strict.data as TextDiffData;
      expect(sData.summary.changed + sData.summary.added + sData.summary.removed).toBeGreaterThan(
        0,
      );
    }

    const relaxed = compareTexts(left, right, { ignoreWhitespace: true, ignoreCase: true });
    expect(relaxed.ok).toBe(true);
    if (relaxed.ok) {
      const rData = relaxed.data as TextDiffData;
      expect(rData.summary.changed).toBe(0);
      expect(rData.summary.added).toBe(0);
      expect(rData.summary.removed).toBe(0);
      expect(rData.summary.unchanged).toBe(2);
    }
  });

  it('handles JSON wrapper payload for worker and enforces size/granularity limits', () => {
    const res = engine(JSON.stringify({ left: 'line1\nline2', right: 'line1\nline3' }), undefined, {
      progress: () => undefined,
    });
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.output).toContain('- line2\n+ line3');

    const tooManyChars = compareTexts('a'.repeat(TEXT_DIFF_MAX_CHARS_PER_SIDE + 1), 'a', {
      granularity: 'char',
    });
    expect(tooManyChars.ok).toBe(false);
    if (!tooManyChars.ok) {
      expect(tooManyChars.diagnostics[0]?.code).toBe('DIFF_INPUT_TOO_LARGE_FOR_GRANULARITY');
    }

    const tooBigBytes = compareTexts('a'.repeat(TEXT_DIFF_HARD_BYTES), 'b');
    expect(tooBigBytes.ok).toBe(false);
    if (!tooBigBytes.ok) expect(tooBigBytes.diagnostics[0]?.code).toBe('INPUT_TOO_LARGE');
  });
});
