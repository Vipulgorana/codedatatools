import { describe, expect, it, vi } from 'vitest';
import { makePdf, readPdf } from '../../../tests/support/pdf';
import { runPdfTask, type PdfTask } from './index';

const context = () => ({ progress: vi.fn(), encodeImage: () => Promise.resolve(null) });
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
});
