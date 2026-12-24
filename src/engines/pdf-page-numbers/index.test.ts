import { degrees, PDFDocument } from '@cantoo/pdf-lib';
import { describe, expect, it } from 'vitest';
import { readPdf, readPlaces } from '../../../tests/support/pdf';
import { addNumbers } from './apply';
import { engine, PAGE_NUMBER_CODES, placeNumber, planNumbers, type NumberOptions } from './index';

const run = (input: string) => engine(input, undefined, { progress: () => undefined });
const OPTIONS: NumberOptions = {
  format: 'pageOf',
  position: 'bottom-left',
  pages: '',
  first: 1,
  size: 10,
  color: '#000000',
};
const blank = async (turns: number[]) => {
  const document = await PDFDocument.create();
  for (const turn of turns) document.addPage([300, 400]).setRotation(degrees(turn));
  return document;
};

describe('pdf-page-numbers', () => {
  it('counts only the pages that get a number', () => {
    const plan = planNumbers(5, { pages: '4, 2-3, 3', first: 7, format: 'of' });
    expect(plan.ok && [...plan.labels]).toEqual([
      [2, '7 / 9'],
      [3, '8 / 9'],
      [4, '9 / 9'],
    ]);
  });

  it('puts outer numbers right on odd pages and left on even ones', () => {
    const frame = { width: 200, height: 100 };
    expect(placeNumber('top-outer', 1, frame, 30, 10).x).toBe(142);
    expect(placeNumber('top-outer', 2, frame, 30, 10).x).toBe(28);
    expect(placeNumber('bottom-center', 2, frame, 30, 10)).toEqual({ x: 85, y: 28 });
  });

  it.each([0, 90, 180, 270])(
    'stands upright in the corner of a page turned by %i',
    async (turn) => {
      const document = await blank([turn]);
      await addNumbers(document, OPTIONS, () => Promise.resolve(null));
      const [page] = await readPlaces(await document.save());
      expect(page?.width).toBe(turn % 180 ? 400 : 300);
      expect(page?.texts).toEqual([{ text: 'Page 1 of 1', x: 28, y: 28, angle: 0 }]);
    },
  );

  it('leaves out the cover', async () => {
    const document = await blank([0, 0, 0]);
    const options = { ...OPTIONS, pages: '2-', first: 2, format: 'plain' as const };
    expect(await addNumbers(document, options, () => Promise.resolve(null))).toBe(2);
    expect((await readPdf(await document.save())).text).toEqual(['', '2', '3']);
    await expect(
      addNumbers(document, { ...options, pages: '9' }, () => Promise.resolve(null)),
    ).rejects.toThrow(/no page 9/);
  });

  it('answers for the examples of the page and documents every code', () => {
    expect(run('count=3\npages=2-\nformat=of').output).toBe(
      'Sheet 1: –\nSheet 2: 1 / 2\nSheet 3: 2 / 2',
    );
    expect(run('count=2\npages=5').diagnostics[0]?.code).toBe(PAGE_NUMBER_CODES[0]);
  });
});
