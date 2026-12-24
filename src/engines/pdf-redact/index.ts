/** Finds a text on a page, so that every place where it stands can be covered. */
import type { Engine } from '../../workspace/contracts';
import type { Box } from '../../workspace/boxes';
import { answer, pdfProblem, plural } from '../pdf-shared';

export const REDACT_CODES = ['PDF_NOTHING_MARKED'] as const;

export interface PlacedText {
  text: string;
  /** The left end of the baseline and the direction of the line, in points as seen, y down. */
  x: number;
  y: number;
  angle: number;
  width: number;
  /** Size of the letters. */
  height: number;
}

/** Widths of letters differ, so a part of a piece is only known roughly. */
const WIDE = /[mwMW@%©—]/;
const NARROW = /[iljtfrI.,:;'|!()[\]\s-]/;
const share = (text: string) =>
  [...text].reduce(
    (sum, letter) => sum + (WIDE.test(letter) ? 1.5 : NARROW.test(letter) ? 0.6 : 1),
    0,
  );

/** The places of `query` on one page, in points. Large and small letters and spaces do not matter. */
export function findText(pieces: readonly PlacedText[], query: string): Box[] {
  const plain = (text: string) => text.normalize('NFKC').toLowerCase().replace(/\s/g, '');
  const wanted = plain(query);
  if (!wanted) return [];
  // One long text for the page. `owner` tells which piece and letter each character came from.
  let all = '';
  const owner: [piece: number, letter: number][] = [];
  pieces.forEach((piece, p) => {
    let at = 0;
    for (const letter of piece.text) {
      const folded = plain(letter);
      all += folded;
      for (let i = 0; i < folded.length; i++) owner.push([p, at]);
      at += letter.length;
    }
  });
  const found: Box[] = [];
  for (let at = all.indexOf(wanted); at >= 0; at = all.indexOf(wanted, at + wanted.length)) {
    const parts = new Map<number, [from: number, to: number]>();
    for (let i = at; i < at + wanted.length; i++) {
      const [p, letter] = owner[i] as [number, number];
      const part = parts.get(p);
      parts.set(p, [part?.[0] ?? letter, letter + 1]);
    }
    for (const [p, [from, to]] of parts) found.push(cover(pieces[p] as PlacedText, from, to));
  }
  return found;
}

/** A little larger than the letters, because a visible rest can give a word away. */
function cover(piece: PlacedText, from: number, to: number): Box {
  const { text, x, y, angle, width, height } = piece;
  const total = share(text) || 1;
  const pad = height * 0.35;
  const start = (share(text.slice(0, from)) / total) * width - (from > 0 ? pad : pad / 3);
  const end = (share(text.slice(0, to)) / total) * width + (to < text.length ? pad : pad / 3);
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const corners = [
    [start, -height * 1.02],
    [end, -height * 1.02],
    [start, height * 0.32],
    [end, height * 0.32],
  ].map(([u = 0, v = 0]) => [x + u * cos - v * sin, y + u * sin + v * cos] as const);
  const left = Math.min(...corners.map(([px]) => px));
  const top = Math.min(...corners.map(([, py]) => py));
  return {
    x: left,
    y: top,
    width: Math.max(...corners.map(([px]) => px)) - left,
    height: Math.max(...corners.map(([, py]) => py)) - top,
  };
}

/** The first line is `find=…`, the others are the lines of a page. */
export const engine: Engine<unknown> = (input) => {
  const [first = '', ...lines] = input.split('\n');
  const query = first.replace(/^find=/, '');
  const count = findText(
    lines.map((text, i) => ({
      text,
      x: 0,
      y: i * 12,
      angle: 0,
      width: text.length * 5,
      height: 10,
    })),
    query,
  ).length;
  if (count === 0) return pdfProblem('PDF_NOTHING_MARKED', 'Mark something on a page first.');
  return answer(`Found: ${plural(count, 'place')} to cover`);
};
