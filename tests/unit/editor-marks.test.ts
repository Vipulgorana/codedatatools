import { describe, expect, it } from 'vitest';
import { decorate } from '../../src/islands/workspace/editor-marks';

function list(marks: { from: number; to: number }[], length: number): string[] {
  const out: string[] = [];
  decorate(marks, length).between(0, length, (from, to, value) => {
    out.push(`${from}-${to} ${(value.spec as { class?: string }).class ?? 'empty'}`);
  });
  return out;
}

describe('marks in the text', () => {
  it('alternates the shade, so that neighbours stay apart', () => {
    expect(
      list(
        [
          { from: 0, to: 2 },
          { from: 2, to: 4 },
          { from: 6, to: 7 },
        ],
        8,
      ),
    ).toEqual(['0-2 cm-mark-a', '2-4 cm-mark-b', '6-7 cm-mark-a']);
  });
  it('shows a match without characters, and leaves out what lies beyond the text', () => {
    expect(
      list(
        [
          { from: 1, to: 1 },
          { from: 3, to: 9 },
        ],
        4,
      ),
    ).toEqual(['1-1 empty']);
  });
});
