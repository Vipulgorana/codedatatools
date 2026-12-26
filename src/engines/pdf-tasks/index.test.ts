import { PDFDocument, PDFName, PDFRawStream, PDFDict } from '@cantoo/pdf-lib';
import { describe, expect, it, vi } from 'vitest';
import { makePdf, readPdf } from '../../../tests/support/pdf';
import { runPdfTask, type PdfTask } from './index';

const context = () => ({
  progress: vi.fn(),
  encodeImage: () => Promise.resolve(null),
  drawText: () => Promise.resolve(null),
});
const run = (task: PdfTask, tools = context()) => runPdfTask(task, tools);
const pdf = async (label: string, pages: number) => ({
  bytes: (await makePdf(label, pages)) as Uint8Array<ArrayBuffer>,
});

describe('pdf-tasks', () => {
  it('splits into one file for each list of pages and reports progress', async () => {
    const tools = context();
    const file = await pdf('Cut', 4);
    const { files, info } = await run({ task: 'split', file, parts: [[1, 2], [4]] }, tools);
    const read = await Promise.all(files.map((f) => readPdf(f)));
    expect(read.map((r) => r.text)).toEqual([['Cut page 1', 'Cut page 2'], ['Cut page 4']]);
    expect(info).toEqual({ pages: 4, isSigned: false });
    expect(tools.progress.mock.calls).toEqual([
      [0, 2],
      [1, 2],
    ]);
  });

  it('protects a file and unlocks it again', async () => {
    const options = {
      password: 'harbour-draft',
      cipher: 'AES-256' as const,
      allowPrinting: true,
      allowCopying: true,
      allowChanges: true,
    };
    const { files } = await run({ task: 'protect', file: await pdf('Key', 2), options });
    const [bytes] = files;
    if (!bytes) throw new Error('no file');
    await expect(readPdf(bytes)).rejects.toThrow(/password/i);
    await expect(run({ task: 'unlock', file: { bytes } })).rejects.toMatchObject({
      code: 'PDF_PASSWORD_NEEDED',
    });
    const free = await run({ task: 'unlock', file: { bytes, password: 'harbour-draft' } });
    expect((await readPdf(free.files[0] as Uint8Array)).text).toEqual(['Key page 1', 'Key page 2']);
  });

  it('merges files in the order of the picks', async () => {
    const files = [await pdf('A', 1), await pdf('B', 2)];
    const picks = [
      { source: 1, page: 1 },
      { source: 0, page: 0 },
    ];
    const made = await run({ task: 'assemble', files, picks });
    expect(made.info.pages).toBe(2);
    expect((await readPdf(made.files[0] as Uint8Array)).text).toEqual(['B page 2', 'A page 1']);
  });

  it('compresses a file without images and keeps its text', async () => {
    const file = await pdf('Text', 3);
    const made = await run({ task: 'compress', file, level: 'medium', maxBytes: 0 });
    expect(made.info).toMatchObject({ images: 0, changed: 0 });
    expect(made.files[0]?.length).toBeLessThan(file.bytes.length);
    expect((await readPdf(made.files[0] as Uint8Array)).text).toEqual(
      (await readPdf(file.bytes)).text,
    );
  });

  it('counts the sheets and not the pages that were put on them', async () => {
    const options = { kind: 'booklet', paper: 'a4', isDown: false, border: false } as const;
    const made = await run({ task: 'sheets', file: await pdf('S', 6), options });
    expect(made.info.pages).toBe(4);
    const { text } = await readPdf(made.files[0] as Uint8Array);
    expect(text).toHaveLength(4);
    expect(text[1]).toMatch(/S page 2/);
    expect(text[3]).toMatch(/S page 4.*S page 5/);
  });

  it('numbers, marks and flattens the same file one after the other', async () => {
    const file = await pdf('Doc', 2);
    const numbers = await run({
      task: 'numbers',
      file,
      options: {
        format: 'of',
        position: 'top-right',
        pages: '',
        first: 1,
        size: 11,
        color: '#334155',
      },
    });
    const marked = await run({
      task: 'watermark',
      file: { bytes: numbers.files[0] as Uint8Array<ArrayBuffer> },
      options: {
        text: 'DRAFT',
        layout: 'diagonal',
        size: 'medium',
        opacity: 25,
        color: '#64748b',
        pages: '1',
      },
    });
    const flat = await run({
      task: 'flatten',
      file: { bytes: marked.files[0] as Uint8Array<ArrayBuffer> },
      options: { fields: true, comments: true },
    });
    expect([numbers, marked, flat].map((r) => r.info.changed)).toEqual([2, 1, 2]);
    const read = await readPdf(flat.files[0] as Uint8Array);
    expect(read.text[0]).toMatch(/Doc page 1.*1 \/ 2.*DRAFT.*Doc value 1/);
    expect(read.text[1]).not.toContain('DRAFT');
    expect(read.fields).toEqual({});
  });

  it.each(['without a look', 'with an empty look'])(
    'flattens an answer that was saved %s, with a font that is in the file',
    async (kind) => {
      const document = await PDFDocument.load(await makePdf('Doc', 1));
      const { context: objects } = document;
      for (const field of document.getForm().getFields())
        for (const widget of field.acroField.getWidgets()) {
          if (kind === 'without a look') widget.dict.delete(PDFName.of('AP'));
          else
            widget.setNormalAppearance(
              objects.register(
                objects.stream('0.9 g 0 0 90 20 re f /Tx BMC EMC', { BBox: [0, 0, 90, 20] }),
              ),
            );
        }
      const bytes = (await document.save({
        updateFieldAppearances: false,
      })) as Uint8Array<ArrayBuffer>;
      const flat = await run({
        task: 'flatten',
        file: { bytes },
        options: { fields: true, comments: true },
      });
      const made = await PDFDocument.load(flat.files[0] as Uint8Array);
      const fonts = made.context
        .enumerateIndirectObjects()
        .flatMap(([, item]) => (item instanceof PDFRawStream ? [item.dict] : []))
        .map((dict) => dict.lookupMaybe(PDFName.of('Resources'), PDFDict))
        .flatMap((all) => all?.lookupMaybe(PDFName.of('Font'), PDFDict)?.entries() ?? []);
      expect(fonts.length).toBeGreaterThan(0);
      for (const [, font] of fonts) expect(made.context.lookup(font)).toBeInstanceOf(PDFDict);
      expect((await readPdf(flat.files[0] as Uint8Array)).text[0]).toContain('Doc value 1');
    },
  );

  it('shows the details of a file and saves it without them', async () => {
    const file = await pdf('Info', 1);
    const { details } = await run({ task: 'details', file });
    expect(details?.fields.title).toBe('Info title');
    const options = { values: { title: '', author: '' }, removeRest: true };
    const made = await run({ task: 'metadata', file, options });
    expect((await readPdf(made.files[0] as Uint8Array)).title).toBeUndefined();
  });
});
