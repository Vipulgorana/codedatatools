import { formatFileSize } from '../../engines/image-output';
import { LEVELS, PAGE_LADDER, type Level } from '../../engines/pdf-compress';
import { pageSize } from '../../engines/pdf-to-image';
import { baseName } from '../../engines/pdf-shared';
import { buildPdf, type PdfImage, type PageLayout } from '../../engines/pdf-images';
import { encodeCanvas, freeCanvas } from './imageCanvas';
import { PdfBatchWorkspace, type PdfBatchConfig, type PdfJob } from './PdfBatchWorkspace';
import { drawPage, pdfBlob, runPdf } from './pdfFiles';

/** Every page as one JPEG picture. Tries stronger steps until the file fits. */
async function asPictures(job: PdfJob, maxBytes: number): Promise<Blob> {
  const { view, signal, onProgress } = job;
  let best: Blob | null = null;
  for (const { dpi, quality } of PAGE_LADDER) {
    const pages: { image: PdfImage; layout: PageLayout }[] = [];
    for (let number = 1; number <= view.numPages; number++) {
      signal.throwIfAborted();
      onProgress(number, view.numPages);
      const page = (await view.getPage(number)).getViewport({ scale: 1 });
      const { scale } = pageSize(page.width, page.height, dpi);
      const canvas = await drawPage(view, number, { scale }, signal);
      const { width, height } = canvas;
      const jpeg = await encodeCanvas(canvas, 'jpeg', quality).finally(() => freeCanvas(canvas));
      const bytes = new Uint8Array(await jpeg.arrayBuffer());
      const box = { width: page.width, height: page.height };
      pages.push({
        image: { width, height, components: 3, coding: 'jpeg', bytes },
        layout: { ...box, image: { x: 0, y: 0, ...box } },
      });
    }
    best = new Blob(buildPdf(pages) as Uint8Array<ArrayBuffer>[], { type: 'application/pdf' });
    if (best.size <= maxBytes) break;
  }
  return best as Blob;
}

const LEVEL_HINTS: Record<Level, string> = {
  light: 'Images stay close to the original. Text stays sharp.',
  medium: 'Good for most uses. Text stays sharp.',
  strong: 'Smallest file. Images lose detail, text stays sharp.',
};

export function PdfCompressor({ name }: { name: string }) {
  const config: PdfBatchConfig = {
    toolName: name,
    toolId: 'compress-pdf',
    zipName: 'compressed-pdfs',
    // A limit replaces the strength, and choosing a strength removes the limit.
    adjust: (values, changed) => (changed === 'level' ? { ...values, target: 0 } : values),
    options: (values) => [
      {
        type: 'number',
        id: 'target',
        label: 'Make it smaller than',
        hint: 'Type the limit your form gives.',
        default: 0,
        min: 0,
        max: 100_000,
        blank: 'e.g. 500',
        unit: 'KB',
        quick: [100, 200, 500, 1000, 2000],
        isMain: true,
      },
      {
        type: 'select',
        id: 'level',
        label: 'Or pick a strength',
        buttons: true,
        isMain: true,
        isIdle: Number(values['target']) > 0,
        default: 'medium',
        choices: Object.entries(LEVELS).map(([value, { label }]) => ({
          value,
          label,
          hint: LEVEL_HINTS[value as Level],
        })),
      },
      ...(Number(values['target']) > 0
        ? [
            {
              type: 'checkbox' as const,
              id: 'pictures',
              label: 'Pages as pictures if needed',
              hint: 'Only when the limit can’t be met otherwise. Text can then no longer be searched or copied.',
              default: true,
            },
          ]
        : []),
    ],
    process: async (job) => {
      const { name: file, bytes, password, values, signal, onProgress } = job;
      const maxBytes = Number(values['target']) * 1000;
      const { files, info } = await runPdf(
        {
          task: 'compress',
          file: { bytes, password },
          level: values['level'] as Level,
          maxBytes,
        },
        signal,
        onProgress,
      );
      let blob = pdfBlob(files[0] as Uint8Array<ArrayBuffer>);
      const notes: string[] = [];
      let isSame = false;
      if (!password && blob.size >= bytes.length) {
        blob = pdfBlob(bytes);
        isSame = true;
      }
      if (maxBytes && blob.size > maxBytes && values['pictures'] === true) {
        const pictures = await asPictures(job, maxBytes);
        if (pictures.size < blob.size) {
          blob = pictures;
          isSame = false;
          notes.push('The pages are pictures now, so the text can’t be searched or copied.');
        }
      }
      if (maxBytes && blob.size > maxBytes)
        notes.push(`This is as small as it gets here, above your limit of ${values['target']} KB.`);
      else if (isSame && bytes.length > (maxBytes || 0))
        notes.push(
          info.images
            ? 'Nothing to gain: the images are already compressed as much as this setting would.'
            : 'Nothing to gain: this PDF has no images, and its text is compressed already.',
        );
      else if (info.changed) notes.push(`${info.changed} of ${info.images} images made smaller.`);
      if (password) notes.push('The new file has no password.');
      if (info.isSigned && !isSame)
        notes.push('The digital signature in this file is no longer valid in the new one.');
      return {
        files: [{ name: `${baseName(file)}-compressed.pdf`, blob }],
        preview: 'pdf',
        ...(isSame ? { summary: `The file stays as it is, ${formatFileSize(bytes.length)}.` } : {}),
        notes,
      };
    },
  };
  return <PdfBatchWorkspace config={config} />;
}
