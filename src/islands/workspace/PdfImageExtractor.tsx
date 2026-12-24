import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import { isSmall, nameImages, type FoundImage } from '../../engines/pdf-extract-images';
import { formatFileSize } from '../../engines/image-output';
import { baseName, plural } from '../../engines/pdf-shared';
import { encodeCanvas, freeCanvas } from './imageCanvas';
import { PdfBatchWorkspace, type PdfBatchConfig } from './PdfBatchWorkspace';
import { paintedImages, PdfError, runPdf } from './pdfFiles';

interface Decoded extends FoundImage {
  extension: string;
  blob: Blob;
}
/** Fax, JPEG 2000 and printing colors: PDF.js has to decode them, and they are saved as PNG. */
async function decodeOthers(
  view: PDFDocumentProxy,
  others: readonly FoundImage[],
  signal: AbortSignal,
): Promise<Decoded[]> {
  const images: Decoded[] = [];
  const open = [...others];
  for (const number of new Set(others.map((o) => o.page))) {
    signal.throwIfAborted();
    const page: PDFPageProxy = await view.getPage(number);
    for await (const canvas of paintedImages(page)) {
      const { width, height } = canvas;
      const at = open.findIndex(
        (o) => o.page === number && o.width === width && o.height === height,
      );
      if (at >= 0) {
        open.splice(at, 1);
        const blob = await encodeCanvas(canvas, 'png', 1);
        images.push({ page: number, width, height, extension: 'png', blob });
      }
      freeCanvas(canvas);
    }
    page.cleanup();
  }
  return images;
}

export function PdfImageExtractor({ name }: { name: string }) {
  const config: PdfBatchConfig = {
    toolName: name,
    toolId: 'extract-images-from-pdf',
    zipName: 'pdf-images',
    options: () => [
      {
        type: 'checkbox',
        id: 'small',
        label: 'Also tiny images',
        hint: 'Images with a side below 48 pixels are often only bullets, lines or shadows.',
        default: false,
      },
    ],
    process: async ({ name: file, bytes, password, view, values, signal, onProgress }) => {
      const keepSmall = values['small'] === true;
      const { files, extraction } = await runPdf(
        { task: 'images', file: { bytes, password }, keepSmall },
        signal,
        onProgress,
      );
      const { images = [], others = [], small = 0 } = extraction ?? {};
      const direct = files.map((data, i): Decoded => {
        const image = images[i] as (typeof images)[number];
        const type = image.extension === 'jpg' ? 'image/jpeg' : 'image/png';
        return { ...image, blob: new Blob([data], { type }) };
      });
      const decoded = await decodeOthers(view, others, signal);
      const all = [...direct, ...decoded]
        .filter((image) => keepSmall || !isSmall(image))
        .sort((a, b) => a.page - b.page);
      if (all.length === 0)
        throw new PdfError(
          small
            ? `This PDF only has tiny images (${small}). Tick “Also tiny images” to get them.`
            : 'There are no images in this PDF. Drawings and charts made of lines don’t count.',
        );
      const names = nameImages(baseName(file), all, view.numPages);
      const missing = others.length - decoded.length;
      const size = all.reduce((sum, image) => sum + image.blob.size, 0);
      return {
        files: all.map((image, i) => ({ name: names[i] as string, blob: image.blob })),
        preview: 'images',
        summary: `${plural(all.length, 'image')}, ${formatFileSize(size)} in total`,
        notes: [
          ...(small ? [`${plural(small, 'tiny image')} left out.`] : []),
          ...(missing > 0 ? [`${plural(missing, 'image')} could not be read.`] : []),
        ],
      };
    },
  };
  return <PdfBatchWorkspace config={config} />;
}
