import { degrees, PDFDocument } from '@cantoo/pdf-lib';
import { describe, expect, it } from 'vitest';
import { makePdf, readPdf, readPlaces } from '../../../tests/support/pdf';
import { makeSheets } from './apply';
import { engine, layoutSheet, planSheets, SHEET_CODES, SHEETS, type SheetKind } from './index';

const run = (input: string) => engine(input, undefined, { progress: () => undefined });
const TALL = { width: 210, height: 297 };

describe('pdf-sheet', () => {
  it('fills the sheets in order', () => {
    expect(planSheets(5, '2')).toEqual([[1, 2], [3, 4], [5]]);
    expect(planSheets(3, '4')).toEqual([[1, 2, 3]]);
  });

  it('sorts a booklet so that the folded stack reads from front to back', () => {
    expect(planSheets(8, 'booklet')).toEqual([
      [8, 1],
      [2, 7],
      [6, 3],
      [4, 5],
    ]);
    expect(planSheets(5, 'booklet')).toEqual([
      [0, 1],
      [2, 0],
      [0, 3],
      [4, 5],
    ]);
    // The right half of a front and the left half of its back are the same leaf.
    for (let count = 1; count < 30; count++) {
      const sides = planSheets(count, 'booklet');
      const leaves = sides.flatMap((side, i) => (i % 2 ? [] : [[side[1], sides[i + 1]?.[0]]]));
      for (const [front, back] of leaves) if (back) expect(back).toBe((front as number) + 1);
      expect(
        sides
          .flat()
          .filter(Boolean)
          .sort((a, b) => a - b),
      ).toEqual(Array.from({ length: count }, (_, i) => i + 1));
    }
  });

  it('turns the paper when the pages get larger that way, and keeps places apart', () => {
    expect(layoutSheet({ kind: '2', paper: 'a4', isDown: false }, TALL).width).toBeCloseTo(842, 0);
    const wide = layoutSheet({ kind: '2', paper: 'a4', isDown: false }, { width: 16, height: 9 });
    expect(wide.width).toBeCloseTo(595, 0);
    for (const kind of Object.keys(SHEETS) as SheetKind[]) {
      const { width, height, cells } = layoutSheet({ kind, paper: 'letter', isDown: false }, TALL);
      expect(cells).toHaveLength(kind === 'booklet' ? 2 : Number(kind));
      for (const [i, a] of cells.entries()) {
        expect(a.x >= 0 && a.y >= 0 && a.x + a.width <= width && a.y + a.height <= height).toBe(
          true,
        );
        for (const b of cells.slice(i + 1))
          expect(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y >= b.y + b.height).toBe(true);
      }
    }
    const [first, second] = layoutSheet({ kind: '4', paper: 'a4', isDown: true }, TALL).cells;
    expect(first?.x).toBe(second?.x);
  });

  it('puts whole pages with their form values on the sheets', async () => {
    const source = await PDFDocument.load(await makePdf('Slide', 5));
    const options = { kind: '4', paper: 'a4', isDown: false, border: true } as const;
    const read = await readPdf(await (await makeSheets(source, options)).save());
    expect(read.text).toHaveLength(2);
    expect(read.text[0]).toContain('Slide page 1');
    expect(read.text[0]).toContain('Slide value 4');
    expect(read.text[1]).toContain('Slide page 5');
    expect(read.fields).toEqual({});
  });

  it.each([90, 180, 270])('shows a page turned by %i the way it was shown', async (turn) => {
    const source = await PDFDocument.create();
    const page = source.addPage([300, 400]);
    page.setRotation(degrees(turn));
    page.drawText('Upright', { x: 150, y: 200, size: 10, rotate: degrees(turn) });
    const options = { kind: '2', paper: 'a4', isDown: false, border: false } as const;
    const [sheet] = await readPlaces(await (await makeSheets(source, options)).save());
    expect(sheet?.texts).toMatchObject([{ text: 'Upright', angle: 0 }]);
  });

  it('answers for the examples of the page and documents every code', () => {
    expect(run('count=10\nsheet=4').output).toBe(
      'Sheet 1: page 1, 2, 3, 4\nSheet 2: page 5, 6, 7, 8\nSheet 3: page 9, 10\nPaper: 3 sheets',
    );
    expect(run('count=8\nsheet=booklet').output).toContain('Sheet 1, front: 8 | 1');
    expect(run('sheet=5').diagnostics[0]?.code).toBe(SHEET_CODES[0]);
  });
});
