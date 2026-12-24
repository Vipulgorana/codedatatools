import { inflateSync } from 'node:zlib';
import { PDFDocument, PDFRawStream } from '@cantoo/pdf-lib';
import { describe, expect, it } from 'vitest';
import { latin1, makePdf, readPdf } from '../../../tests/support/pdf';
import { assemble, isSigned, openPdf, PdfProblem, rebuild, savePdf } from './index';

const open = async (label: string, pages: number, field?: string) =>
  openPdf(await makePdf(label, pages, field));
const code = (promise: Promise<unknown>) =>
  promise.then(
    () => 'no error',
    (error: unknown) => (error instanceof PdfProblem ? error.code : String(error)),
  );
const picks = (...pages: number[]) => pages.map((page) => ({ source: 0, page: page - 1 }));

/** All streams of a file, unpacked. */
async function everything(bytes: Uint8Array): Promise<string> {
  const document = await PDFDocument.load(bytes);
  return document.context
    .enumerateIndirectObjects()
    .map(([, object]) => {
      if (!(object instanceof PDFRawStream)) return object.toString();
      const raw = object.getContents();
      return latin1(object.dict.toString().includes('FlateDecode') ? inflateSync(raw) : raw);
    })
    .join('\n');
}
const hex = (text: string) => Buffer.from(text).toString('hex').toUpperCase();

describe('pdf-document', () => {
  it('writes the same document again with its links, bookmarks and fields', async () => {
    const source = await makePdf('Plan', 3);
    const again = await readPdf(await savePdf(await rebuild(await openPdf(source))));
    expect(again).toEqual(await readPdf(source));
    expect(again.text).toEqual(['Plan page 1', 'Plan page 2', 'Plan page 3']);
    expect(again.links).toEqual([[2, 3], [], []]);
    expect(again.bookmarks).toEqual([
      'Plan bookmark 1: 1',
      'Plan bookmark 2: 2',
      'Plan bookmark 3: 3',
    ]);
    expect(again.fields).toEqual({
      'Plan-1': 'Plan value 1',
      'Plan-2': 'Plan value 2',
      'Plan-3': 'Plan value 3',
    });
    expect(again.title).toBe('Plan title');
  });

  it('leaves nothing of a removed page in the file', async () => {
    const source = await makePdf('Secret', 3);
    // Both checks find page 2 in the source, so finding nothing later means something.
    expect(await everything(source)).toContain(hex('Secret page 2'));
    const bytes = await savePdf(await assemble([await openPdf(source)], picks(3, 1)));
    const made = await readPdf(bytes);
    expect(made.text).toEqual(['Secret page 3', 'Secret page 1']);
    // The link to page 2 is still there, but leads nowhere.
    expect(made.links).toEqual([[], [0, 1]]);
    expect(made.bookmarks).toEqual(['Secret bookmark 1: 2', 'Secret bookmark 3: 1']);
    expect(Object.keys(made.fields).sort()).toEqual(['Secret-1', 'Secret-3']);
    const all = await everything(bytes);
    expect(all).toContain(hex('Secret page 1'));
    for (const gone of ['Secret page 2', 'Secret value 2']) expect(all).not.toContain(hex(gone));
    expect(all).not.toContain('Secret-2');
  });

  it('turns and repeats pages', async () => {
    const document = await open('Turn', 2);
    const made = await assemble(
      [document],
      [
        { source: 0, page: 0, rotate: 90 },
        { source: 0, page: 0, rotate: 270 },
        { source: 0, page: 1 },
      ],
    );
    const result = await readPdf(await savePdf(made));
    expect(result.text).toEqual(['Turn page 1', 'Turn page 1', 'Turn page 2']);
    expect(result.rotation).toEqual([90, 270, 0]);
    // A rotation adds to the one that the page has.
    const again = await assemble([made], [{ source: 0, page: 1, rotate: 180 }]);
    expect((await readPdf(await savePdf(again))).rotation).toEqual([90]);
  });

  it('joins documents, groups their bookmarks and keeps equal field names apart', async () => {
    const documents = [await open('One', 2, 'name'), await open('Two', 1, 'name')];
    const made = await assemble(
      documents,
      [
        { source: 0, page: 0 },
        { source: 0, page: 1 },
        { source: 1, page: 0 },
      ],
      { bookmarkNames: ['one', 'two'] },
    );
    const result = await readPdf(await savePdf(made));
    expect(result.text).toEqual(['One page 1', 'One page 2', 'Two page 1']);
    expect(result.bookmarks).toEqual([
      'one: 1',
      ' One bookmark 1: 1',
      ' One bookmark 2: 2',
      'two: 3',
      ' Two bookmark 1: 3',
    ]);
    expect(Object.keys(result.fields)).toHaveLength(3);
    expect(Object.values(result.fields).sort()).toEqual([
      'One value 1',
      'One value 2',
      'Two value 1',
    ]);
  });

  it('leaves the source documents unchanged', async () => {
    const document = await open('Same', 2);
    const before = latin1(await savePdf(await rebuild(document)));
    await assemble([document], picks(2));
    expect(latin1(await savePdf(await rebuild(document)))).toBe(before);
  });

  it('keeps attached files, or leaves them out', async () => {
    const source = await PDFDocument.create();
    source.addPage([200, 200]);
    await source.attach(new TextEncoder().encode('a;b'), 'data.csv', { mimeType: 'text/csv' });
    const document = await openPdf(await source.save());
    const kept = await savePdf(await rebuild(document));
    expect(await everything(kept)).toContain('a;b');
    const left = await savePdf(await assemble([document], picks(1), { attachments: false }));
    expect(await everything(left)).not.toContain('a;b');
  });

  it('names the problem with a file that cannot be opened', async () => {
    const text = (content: string) => new TextEncoder().encode(content);
    expect(await code(openPdf(text('<svg onload="x"/>')))).toBe('PDF_NOT_A_PDF');
    expect(await code(openPdf(text('%PDF-1.7\nnothing else')))).toBe('PDF_DAMAGED');
    expect(await code(openPdf(new Uint8Array()))).toBe('PDF_NOT_A_PDF');
    expect(await code(assemble([await open('Few', 1)], picks(2)))).toBe('PDF_TASK');
  });

  it('notices a digital signature', async () => {
    const document = await open('Sign', 1);
    expect(isSigned(document)).toBe(false);
    const { context } = document;
    const field = context.register(
      context.obj({ FT: 'Sig', T: 'x', V: { Type: 'Sig', ByteRange: [0, 1, 2, 3] } }),
    );
    document.getForm().acroForm.addField(field);
    expect(isSigned(document)).toBe(true);
  });
});
