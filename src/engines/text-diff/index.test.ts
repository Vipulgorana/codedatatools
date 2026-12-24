import { describe, expect, it } from 'vitest';
import {
  compareTexts,
  engine,
  TEXT_DIFF_HARD_BYTES,
  TEXT_DIFF_MAX_CHARS_PER_SIDE,
  type TextDiffData,
} from './index';
import { markWords } from './lines';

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

  const rowsOf = (left: string, right: string) => {
    const res = compareTexts(left, right);
    if (!res.ok) throw new Error('comparison failed');
    return (res.data as TextDiffData).sideRows;
  };

  it('puts two versions of a line in one row, also when a new line comes before them', () => {
    const rows = rowsOf(
      'version: 1.0.0\n  - xml\nnote: runs in your browser',
      'version: 1.2.0\n  - xml\n  - text\nnote: runs in your browser only',
    );
    expect(rows.map((r) => [r.kind, r.leftText, r.rightText])).toEqual([
      ['changed', 'version: 1.0.0', 'version: 1.2.0'],
      ['equal', '  - xml', '  - xml'],
      ['added', '', '  - text'],
      ['changed', 'note: runs in your browser', 'note: runs in your browser only'],
    ]);
  });

  it('does not call the last line changed because a line follows it', () => {
    expect(rowsOf('a\nb', 'a\nb\nc').map((r) => r.kind)).toEqual(['equal', 'equal', 'added']);
    expect(rowsOf('a\n', 'a\n').map((r) => r.kind)).toEqual(['equal']);
    // A line break at the end is a difference, shown as an empty last line.
    expect(rowsOf('a', 'a\n')).toEqual([
      { kind: 'equal', leftLine: 1, rightLine: 1, leftText: 'a', rightText: 'a' },
      { kind: 'added', rightLine: 2, leftText: '', rightText: '' },
    ]);
  });

  it('keeps every line of random texts, in order and with its number', () => {
    let seed = 7;
    const random = (n: number) => (seed = (seed * 48_271) % 2_147_483_647) % n;
    const pool = ['', 'a b c', 'a b d', 'x', 'x y', '  a b c', 'z z z'];
    const text = () =>
      Array.from({ length: random(12) }, () => pool[random(pool.length)]).join('\n');
    for (let i = 0; i < 2_000; i++) {
      const [left, right] = [text(), text()];
      const rows = rowsOf(left, right);
      for (const [source, side, line] of [
        [left, 'leftText', 'leftLine'],
        [right, 'rightText', 'rightLine'],
      ] as const) {
        const own = rows.filter((r) => r[line] !== undefined);
        expect(own.map((r) => r[line])).toEqual(own.map((_, n) => n + 1));
        const lines = source.split('\n');
        const shown = own.map((r) => r[side]);
        if (shown.length < lines.length) shown.push('');
        expect(shown).toEqual(source === '' && own.length === 0 ? [''] : lines);
      }
      expect(rows.every((r) => r.kind !== 'equal' || r.leftText === r.rightText)).toBe(true);
    }
  });
});

describe('markWords', () => {
  const plain = { ignoreWhitespace: false, ignoreCase: false };
  const marked = (left: string, right: string, options = plain) => {
    const parts = markWords(left, right, options);
    expect(parts.left.map((p) => p.text).join('')).toBe(left);
    expect(parts.right.map((p) => p.text).join('')).toBe(right);
    return [parts.left, parts.right].map((side) => side.filter((p) => p.mark).map((p) => p.text));
  };

  it('marks each changed word and nothing else', () => {
    expect(marked('The quick brown fox jumps', 'The fast brown fox leaps')).toEqual([
      ['quick', 'jumps'],
      ['fast', 'leaps'],
    ]);
    expect(marked('note: runs here', 'note: runs here only')).toEqual([[], [' only']]);
  });

  it('respects the options, very different lines and very long lines', () => {
    expect(marked('Total Sum 1', 'total sum 2', { ...plain, ignoreCase: true })).toEqual([
      ['1'],
      ['2'],
    ]);
    expect(marked('alpha, beta', 'completely, else')).toEqual([
      ['alpha, beta'],
      ['completely, else'],
    ]);
    const long = 'w '.repeat(4_000);
    const parts = markWords(`${long}a`, `${long}b`, plain);
    expect(parts.right.find((p) => p.mark)?.text).toBe('b');
  });
});
