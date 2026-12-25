import { PDFDocument, PDFName } from '@cantoo/pdf-lib';
import { describe, expect, it } from 'vitest';
import { latin1, makePdf, readPdf } from '../../../tests/support/pdf';
import { rebuild } from '../pdf-document';
import { readDetails, writeDetails } from './apply';
import { engine, METADATA_CODES, readPdfDate } from './index';

const run = (input: string) => engine(input, undefined, { progress: () => undefined });

async function filled() {
  const document = await PDFDocument.load(await makePdf('Offer', 1), { updateMetadata: false });
  document.setTitle('offer_v7');
  document.setAuthor('Jana Nováková');
  document.setProducer('PScript5');
  document.setCreationDate(new Date(Date.UTC(2026, 2, 14, 9, 30)));
  const { context } = document;
  const info = context.lookup(context.trailerInfo.Info) as unknown as Map<PDFName, unknown> & {
    set: (key: PDFName, value: unknown) => void;
  };
  info.set(PDFName.of('Company'), (await import('@cantoo/pdf-lib')).PDFString.of('Harbour Ltd'));
  const xmp = context.stream('<x:xmpmeta>Jana in XMP</x:xmpmeta>', { Type: 'Metadata' });
  document.catalog.set(PDFName.of('Metadata'), context.register(xmp));
  return document;
}

describe('pdf-metadata', () => {
  it('reads dates of every length', () => {
    expect(readPdfDate("D:20260314093000+01'00'")).toBe('2026-03-14 09:30:00 +01:00');
    expect(readPdfDate('D:20260314093000Z')).toBe('2026-03-14 09:30:00 UTC');
    expect(readPdfDate('2026')).toBe('2026-01-01');
    expect(readPdfDate('yesterday')).toBeNull();
  });

  it('reads what a file says about itself', async () => {
    const details = readDetails(await filled());
    expect(details.fields).toMatchObject({
      title: 'offer_v7',
      author: 'Jana Nováková',
      producer: 'PScript5',
      created: '2026-03-14 09:30:00 UTC',
    });
    expect(details.others).toEqual({ Company: 'Harbour Ltd' });
    expect(details.xmp).toContain('Jana in XMP');
  });

  it('writes new details and leaves nothing of the old ones in the file', async () => {
    const document = await rebuild(await filled());
    writeDetails(document, {
      values: { title: 'Angebot für Müller', author: '' },
      removeRest: true,
    });
    const made = await rebuild(document);
    const bytes = await made.save({ useObjectStreams: false });
    expect((await readPdf(bytes)).title).toBe('Angebot für Müller');
    const again = await PDFDocument.load(bytes, { updateMetadata: false });
    expect(readDetails(again)).toEqual({
      fields: { title: 'Angebot für Müller' },
      others: {},
      xmp: '',
    });
    expect(latin1(bytes)).not.toMatch(/Harbour|Jana|PScript5|CreationDate/);
  });

  it('keeps the entries of programs when asked to', async () => {
    const document = await rebuild(await filled());
    writeDetails(document, { values: { title: 'New' }, removeRest: false });
    const { fields, others, xmp } = readDetails(document);
    expect(fields).toMatchObject({ title: 'New', producer: 'PScript5' });
    expect(others).toEqual({ Company: 'Harbour Ltd' });
    expect(xmp).toBe('');
  });

  it('answers for the example of the page and documents every code', () => {
    expect(run('Title=Offer\nCreationDate=D:20260314').output).toBe(
      'Title: Offer\nCreated: 2026-03-14',
    );
    expect(run('ModDate=soon').diagnostics[0]?.code).toBe(METADATA_CODES[0]);
  });
});
