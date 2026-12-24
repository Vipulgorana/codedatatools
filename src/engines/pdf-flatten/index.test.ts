import { PDFDocument, PDFName, PDFOptionList, StandardFonts } from '@cantoo/pdf-lib';
import { describe, expect, it } from 'vitest';
import { makePdf, readPdf, readPlaces } from '../../../tests/support/pdf';
import { flatten, placeAppearance } from './apply';
import { engine, FLATTEN_CODES } from './index';

const run = (input: string) => engine(input, undefined, { progress: () => undefined });
const n = (name: string) => PDFName.of(name);

/** A page with a field and a stamp, whose look is a form that says "Approved". */
async function withStamp(flags = 4) {
  const document = await PDFDocument.load(await makePdf('Form', 2));
  const { context } = document;
  const font = await document.embedFont(StandardFonts.Helvetica);
  const look = context.stream('BT /F1 10 Tf 2 2 Td (Approved) Tj ET', {
    BBox: [0, 0, 60, 20],
    Resources: { Font: { F1: font.ref } },
  });
  document.getPage(0).node.addAnnot(
    context.register(
      context.obj({
        Type: 'Annot',
        Subtype: 'Stamp',
        Rect: [100, 200, 160, 220],
        F: flags,
        AP: { N: context.register(look) },
      }),
    ),
  );
  return document;
}

describe('pdf-flatten', () => {
  it('fits an appearance into its rectangle, also a turned one', () => {
    expect(placeAppearance([0, 0, 10, 20], [1, 0, 0, 1, 0, 0], [5, 5, 25, 25])).toEqual([
      2, 0, 0, 1, 5, 5,
    ]);
    // A quarter turn puts the box at -20..0, 0..10.
    expect(placeAppearance([0, 0, 10, 20], [0, 1, -1, 0, 0, 0], [0, 0, 20, 10])).toEqual([
      1, 0, 0, 1, 20, 0,
    ]);
    expect(placeAppearance([0, 0, 0, 20], [1, 0, 0, 1, 0, 0], [0, 0, 1, 1])).toBeNull();
  });

  it('turns answers and stamps into text of the page and keeps links', async () => {
    const document = await withStamp();
    expect(await flatten(document, { fields: true, comments: true })).toEqual({
      fields: 2,
      comments: 1,
    });
    const bytes = await document.save();
    const read = await readPdf(bytes);
    expect(read.fields).toEqual({});
    expect(read.links[0]).toEqual([2]);
    expect(read.text[1]).toContain('Form value 2');
    const [page] = await readPlaces(bytes);
    expect(page?.texts).toContainEqual({ text: 'Approved', x: 102, y: 202, angle: 0 });
  });

  it('leaves alone what is not chosen', async () => {
    const onlyComments = await withStamp();
    await flatten(onlyComments, { fields: false, comments: true });
    const read = await readPdf(await onlyComments.save());
    expect(Object.values(read.fields)).toEqual(['Form value 1', 'Form value 2']);
    expect(read.text[0]).toContain('Approved');
    const onlyFields = await withStamp();
    await flatten(onlyFields, { fields: true, comments: false });
    expect((await readPdf(await onlyFields.save())).text[0]).not.toContain('Approved');
  });

  it('does not show a comment that is hidden', async () => {
    const document = await withStamp(2);
    await flatten(document, { fields: true, comments: true });
    expect((await readPdf(await document.save())).text[0]).not.toContain('Approved');
  });

  it('draws an answer that was saved without its look', async () => {
    const document = await withStamp();
    for (const field of document.getForm().getFields())
      for (const widget of field.acroField.getWidgets()) widget.dict.delete(n('AP'));
    await flatten(document, { fields: true, comments: true });
    expect((await readPdf(await document.save())).text[0]).toContain('Form value 1');
  });

  it('keeps the look of a list, which knows how far it was scrolled', async () => {
    const document = await PDFDocument.create();
    const list = document.getForm().createOptionList('Town');
    list.setOptions(Array.from({ length: 40 }, (_, i) => `Town ${i + 1}`));
    list.select('Town 39');
    list.addToPage(document.addPage([300, 400]), { x: 20, y: 20, width: 100, height: 60 });
    const [widget] = list.acroField.getWidgets();
    const font = await document.embedFont(StandardFonts.Helvetica);
    const look = document.context.stream('BT /F1 10 Tf 2 2 Td (Town 39) Tj ET', {
      BBox: [0, 0, 100, 60],
      Resources: { Font: { F1: font.ref } },
    });
    widget?.setNormalAppearance(document.context.register(look));
    document.getForm().acroForm.dict.set(n('NeedAppearances'), document.context.obj(true));
    expect(document.getForm().getField('Town')).toBeInstanceOf(PDFOptionList);
    await flatten(document, { fields: true, comments: true });
    expect((await readPdf(await document.save({ updateFieldAppearances: false }))).text).toEqual([
      'Town 39',
    ]);
  });

  it('answers for the examples of the page and documents every code', () => {
    expect(run('fields=24\ncomments=1\nkeep=comments').output).toBe(
      '24 form fields: part of the page\n1 comment: can still be changed\nLinks: still work',
    );
    expect(run('keep=fields comments').diagnostics[0]?.code).toBe(FLATTEN_CODES[0]);
  });
});
