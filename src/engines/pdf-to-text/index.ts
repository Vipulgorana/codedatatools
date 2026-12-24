/** Puts the pieces of text that PDF.js finds on a page into lines. */
import type { Engine } from '../../workspace/contracts';
import { answer, pdfProblem } from '../pdf-shared';

export const TEXT_CODES = ['PDF_NO_TEXT_FOUND'] as const;

export interface TextPiece {
  text: string;
  /** Left end of the baseline, in points, y up. */
  x: number;
  y: number;
  width: number;
  /** Size of the letters. */
  height: number;
  /** The PDF says that a line ends here. */
  isLineEnd: boolean;
}
export type TextMode = 'reading' | 'layout';
export const TEXT_MODES: Record<TextMode, string> = {
  reading: 'Running text',
  layout: 'Keep columns',
};

/** In the order of the file, which is usually the order for reading. Larger gaps start a paragraph. */
export function readingText(pieces: readonly TextPiece[]): string {
  let out = '';
  let last: TextPiece | null = null;
  for (const piece of pieces) {
    if (last && piece.text) {
      const drop = Math.abs(last.y - piece.y);
      const size = Math.max(last.height, piece.height, 1);
      const isNewLine = out.endsWith('\n') || drop > size * 0.6;
      if (isNewLine) {
        if (!out.endsWith('\n')) out += '\n';
        if ((drop > size * 1.9 || piece.y > last.y + size) && !out.endsWith('\n\n')) out += '\n';
      }
    }
    out += piece.text;
    if (piece.isLineEnd) out = `${out.trimEnd()}\n`;
    if (piece.text.trim()) last = piece;
  }
  return tidy(out);
}

/** Every line where it stands on the page, with spaces for the gaps between columns. */
export function layoutText(pieces: readonly TextPiece[]): string {
  const real = pieces.filter((p) => p.text.trim());
  if (real.length === 0) return '';
  const letters = real.reduce((sum, p) => sum + p.text.length, 0);
  // The usual width of one letter gives the columns of the plain text.
  const letter = Math.max(1, real.reduce((sum, p) => sum + p.width, 0) / letters);
  const left = Math.min(...real.map((p) => p.x));
  const lines: TextPiece[][] = [];
  for (const piece of [...real].sort((a, b) => b.y - a.y || a.x - b.x)) {
    const line = lines.at(-1);
    const [head] = line ?? [];
    if (line && head && Math.abs(head.y - piece.y) <= Math.max(head.height, piece.height) * 0.4)
      line.push(piece);
    else lines.push([piece]);
  }
  let out = '';
  let before: TextPiece | undefined;
  for (const line of lines) {
    const [head] = line;
    if (before && head && before.y - head.y > Math.max(before.height, head.height) * 1.9)
      out += '\n';
    let row = '';
    let end = left;
    for (const piece of line.sort((a, b) => a.x - b.x)) {
      const gap = piece.x - end;
      const column = Math.round((piece.x - left) / letter);
      if (!row || gap > letter * 1.8) row = row.padEnd(Math.max(column, row ? row.length + 2 : 0));
      else if (gap > letter * 0.25 && !/\s$/.test(row)) row += ' ';
      row += piece.text;
      end = piece.x + piece.width;
    }
    out += `${row.trimEnd()}\n`;
    before = head;
  }
  return tidy(out);
}

const tidy = (text: string) =>
  text
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^\n+|\s+$/g, '');

/** One text for all pages. The mark between pages has the number of the page that follows. */
export const joinPages = (
  pages: readonly { number: number; text: string }[],
  withMarks: boolean,
): string =>
  withMarks
    ? pages.map(({ number, text }) => `--- Page ${number} ---\n\n${text}`.trimEnd()).join('\n\n')
    : pages
        .map(({ text }) => text)
        .filter(Boolean)
        .join('\n\n');

/** Pieces as `x y width text`, one on each line. */
export const engine: Engine<unknown> = (input) => {
  const pieces = input.split('\n').flatMap((line) => {
    const match = /^(\d+) (\d+) (\d+) (.+)$/.exec(line);
    if (!match) return [];
    const [x = 0, y = 0, width = 0] = match.slice(1, 4).map(Number);
    return [{ text: match[4] ?? '', x, y, width, height: 10, isLineEnd: false }];
  });
  const text = layoutText(pieces);
  if (!text)
    return pdfProblem(
      'PDF_NO_TEXT_FOUND',
      'This PDF has no text. Its pages are probably pictures.',
    );
  return answer(text);
};
