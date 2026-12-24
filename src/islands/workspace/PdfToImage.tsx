import { formatFileSize, OUTPUTS, type OutputFormat } from '../../engines/image-output';
import { baseName, parsePages, plural } from '../../engines/pdf-shared';
import { imageName, pageSize, RESOLUTIONS } from '../../engines/pdf-to-image';
import { canWriteWebp, encodeCanvas, freeCanvas } from './imageCanvas';
import { PdfBatchWorkspace, type MadeFile, type PdfBatchConfig } from './PdfBatchWorkspace';
import { drawPage, PdfError } from './pdfFiles';

export function PdfToImage({ name }: { name: string }) {
  const config: PdfBatchConfig = {
    toolName: name,
    toolId: 'pdf-to-jpg',
    zipName: 'pdf-pages',
    options: () => [
      {
        type: 'select',
        id: 'format',
        label: 'Save as',
        default: 'jpeg',
        choices: [
          { value: 'jpeg', label: 'JPEG' },
          { value: 'png', label: 'PNG' },
          ...(canWriteWebp() ? [{ value: 'webp', label: 'WebP' }] : []),
        ],
      },
      {
        type: 'select',
        id: 'dpi',
        label: 'Resolution',
        default: '150',
        choices: Object.entries(RESOLUTIONS).map(([value, label]) => ({ value, label })),
      },
      {
        type: 'text',
        id: 'pages',
        label: 'Pages',
        hint: 'For example 1-3, 5. Empty means every page.',
        default: '',
        placeholder: 'All pages',
      },
    ],
    process: async ({ name: file, view, values, signal, onProgress }) => {
      const list = parsePages(String(values['pages']), view.numPages);
      if (!list.ok) throw new PdfError(list.message);
      const pages = [...new Set(list.pages)];
      const format = values['format'] as OutputFormat;
      const files: MadeFile[] = [];
      let largest = { width: 0, height: 0 };
      let isReduced = false;
      for (const [i, number] of pages.entries()) {
        signal.throwIfAborted();
        onProgress(i + 1, pages.length);
        const box = (await view.getPage(number)).getViewport({ scale: 1 });
        const size = pageSize(box.width, box.height, Number(values['dpi']));
        isReduced ||= size.isReduced;
        const canvas = await drawPage(view, number, { scale: size.scale }, signal);
        if (canvas.width * canvas.height > largest.width * largest.height)
          largest = { width: canvas.width, height: canvas.height };
        const blob = await encodeCanvas(canvas, format, 0.9).finally(() => freeCanvas(canvas));
        const { extension } = OUTPUTS[format];
        files.push({ name: imageName(baseName(file), number, view.numPages, extension), blob });
      }
      const size = files.reduce((sum, f) => sum + f.blob.size, 0);
      return {
        files,
        preview: 'images',
        summary: `${plural(files.length, 'image')}, up to ${largest.width} × ${largest.height} px, ${formatFileSize(size)} in total`,
        ...(isReduced
          ? { notes: ['A page is too large for this resolution, so its image is smaller.'] }
          : {}),
      };
    },
  };
  return <PdfBatchWorkspace config={config} />;
}
