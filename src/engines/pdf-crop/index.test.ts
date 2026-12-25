import { degrees, PDFDocument } from '@cantoo/pdf-lib';
import { describe, expect, it } from 'vitest';
import { readPlaces } from '../../../tests/support/pdf';
import { cropPages } from './apply';
import { boxOf, CROP_CODES, engine, marginsOf, MM, pagesToCrop } from './index';

const run = (input: string) => engine(input, undefined, { progress: () => undefined });

describe('pdf-crop', () => {
  it('turns margins into a box and back', () => {
    const margins = { left: 10, top: 20, right: 30, bottom: 40 };
    const box = boxOf(margins, 210 * MM, 297 * MM);
    expect(box?.width).toBeCloseTo(170 / 210);
    const back = marginsOf(box as NonNullable<typeof box>, 210 * MM, 297 * MM);
    expect(back.bottom).toBeCloseTo(40);
    expect(back.right).toBeCloseTo(30);
    expect(boxOf({ ...margins, left: -5 }, 595, 842)?.x).toBe(0);
    expect(boxOf({ ...margins, left: 178 }, 210 * MM, 297 * MM)).toBeNull();
  });

  it('chooses pages', () => {
    expect(pagesToCrop('all', 2, 3)).toEqual([1, 2, 3]);
    expect(pagesToCrop('this', 2, 3)).toEqual([2]);
    expect(pagesToCrop('odd', 2, 3)).toEqual([1, 3]);
    expect(pagesToCrop('even', 2, 1)).toEqual([]);
  });

  it.each([0, 90, 180, 270])('keeps the part that is seen on a page turned by %i', async (turn) => {
    const document = await PDFDocument.create();
    const page = document.addPage([300, 400]);
    page.setCropBox(10, 20, 200, 300);
    page.setRotation(degrees(turn));
    page.drawText('Here', { x: 110, y: 170, size: 10, rotate: degrees(turn) });
    const [before] = await readPlaces(await document.save());
    const [old] = before?.texts ?? [];
    expect(cropPages(document, { x: 0.25, y: 0.1, width: 0.5, height: 0.6 }, [1])).toBe(1);
    const [after] = await readPlaces(await document.save());
    const [now] = after?.texts ?? [];
    const { width, height } = before ?? { width: 0, height: 0 };
    expect([after?.width, after?.height]).toEqual([width * 0.5, height * 0.6].map(Math.round));
    expect(Math.abs((now?.x ?? 0) - ((old?.x ?? 0) - width * 0.25))).toBeLessThanOrEqual(1);
    expect(Math.abs((now?.y ?? 0) - ((old?.y ?? 0) - height * 0.3))).toBeLessThanOrEqual(1);
  });

  it('answers for the examples of the page and documents every code', () => {
    expect(run('page=210x297 mm\nleft=25\ntop=30\nright=25\nbottom=30').output).toBe(
      'New page: 160 × 237 mm',
    );
    expect(run('left=200\nright=20').diagnostics[0]?.code).toBe(CROP_CODES[0]);
  });
});
