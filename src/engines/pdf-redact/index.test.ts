import { decodePDFRawStream, PDFDocument, PDFName, PDFRawStream } from '@cantoo/pdf-lib';
import { describe, expect, it } from 'vitest';
import { latin1, makePdf, readPdf } from '../../../tests/support/pdf';
import { rebuild } from '../pdf-document';
import { replacePages } from './apply';
import { engine, findText, REDACT_CODES, type PlacedText } from './index';

const run = (input: string) => engine(input, undefined, { progress: () => undefined });
/** A black JPEG of 2 × 2 pixels. */
const BLACK =
  '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAFA3PEY8MlBGQUZaVVBfeMiCeG5uePWvuZHI////////////////////////////////////////////////////wAALCAACAAIBAREA/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/9oACAEBAAA/AKVf/9k=';
const piece = (text: string, x: number, y: number, angle = 0): PlacedText => ({
  text,
  x,
  y,
  angle,
  width: text.length * 5,
  height: 10,
});
/** Everything that is in a file, with its streams unpacked. */
async function everythingIn(bytes: Uint8Array) {
  const document = await PDFDocument.load(bytes, { updateMetadata: false });
  const streams = document.context.enumerateIndirectObjects().flatMap(([, object]) => {
    if (!(object instanceof PDFRawStream)) return [];
    if (object.dict.get(PDFName.of('Subtype')) === PDFName.of('Image')) return [];
    return [latin1(decodePDFRawStream(object).decode())];
  });
  const text = latin1(await document.save({ useObjectStreams: false })) + streams.join('\n');
  // Texts are stored as letters or as hexadecimal numbers, with one or two bytes for each letter.
  const hex = [...text.matchAll(/<([0-9A-Fa-f\s]{4,})>/g)].map(([, h = '']) =>
    Buffer.from(h.replace(/\s/g, ''), 'hex').toString('latin1').replace(/\0/g, ''),
  );
  return text + hex.join('\n');
}

describe('pdf-redact', () => {
  it('finds a text whatever its case, its spaces and its pieces', () => {
    const pieces = [piece('Dear Jana', 0, 20), piece(' ', 45, 20), piece('Novak,', 50, 20)];
    const found = findText(pieces, 'jana  NOVAK');
    expect(found).toHaveLength(2);
    const [first, second] = found;
    expect(first?.x).toBeGreaterThan(10);
    expect(first?.x).toBeLessThan(25);
    expect((first?.x ?? 0) + (first?.width ?? 0)).toBeGreaterThanOrEqual(45);
    expect(second?.x).toBeLessThanOrEqual(50);
    expect(findText(pieces, 'Peter')).toEqual([]);
    expect(findText(pieces, '  ')).toEqual([]);
  });

  it('covers the whole height of the letters, also in a turned line', () => {
    const [flat] = findText([piece('Novak', 100, 50)], 'Novak');
    expect(flat?.y).toBeLessThan(41);
    expect((flat?.y ?? 0) + (flat?.height ?? 0)).toBeGreaterThan(52);
    const [up] = findText([piece('Novak', 100, 50, -Math.PI / 2)], 'Novak');
    expect(up?.height).toBeGreaterThan(up?.width ?? 0);
    expect(up?.y).toBeLessThan(26);
  });

  it('leaves nothing of a page in the file, not in fields, bookmarks or details', async () => {
    const jpeg = new Uint8Array(Buffer.from(BLACK, 'base64'));
    const document = await PDFDocument.load(await makePdf('Secret', 3));
    expect(await everythingIn(await document.save())).toMatch(/Secret value 2/);
    const copy = await rebuild(document);
    await replacePages(copy, [{ page: 2, jpeg }]);
    const bytes = await (await rebuild(copy)).save({ useObjectStreams: false });
    const all = await everythingIn(bytes);
    expect(all).not.toMatch(/(page|value|bookmark) 2|Secret-2|Secret title|bookmark/);
    expect(all).toMatch(/Secret value 3/);
    const read = await readPdf(bytes);
    expect(read.text).toEqual(['Secret page 1', '', 'Secret page 3']);
    expect(Object.keys(read.fields)).toEqual(['Secret-1', 'Secret-3']);
    expect(read.bookmarks).toEqual([]);
    expect(read.title).toBeUndefined();
    await expect(replacePages(copy, [])).rejects.toThrow(/Mark/);
  });

  it('answers for the example of the page and documents every code', () => {
    expect(run('find=Jana Novak\nDear Jana Novak,\nCopy to: JANA  NOVAK').output).toBe(
      'Found: 2 places to cover',
    );
    expect(run('find=Peter\nDear Jana').diagnostics[0]?.code).toBe(REDACT_CODES[0]);
  });
});
