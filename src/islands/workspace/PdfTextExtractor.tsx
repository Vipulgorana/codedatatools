import type { TextItem } from 'pdfjs-dist/types/src/display/api';
import { baseName, parsePages, plural } from '../../engines/pdf-shared';
import {
  joinPages,
  layoutText,
  readingText,
  TEXT_MODES,
  type TextPiece,
} from '../../engines/pdf-to-text';
import { PdfBatchWorkspace, type PdfBatchConfig } from './PdfBatchWorkspace';
import { PdfError } from './pdfFiles';

export function PdfTextExtractor({ name }: { name: string }) {
  const config: PdfBatchConfig = {
    toolName: name,
    toolId: 'pdf-to-text',
    zipName: 'pdf-texts',
    options: () => [
      {
        type: 'select',
        id: 'mode',
        label: 'Layout',
        hint: 'Keep columns puts spaces between the columns of a table or an invoice.',
        default: 'reading',
        choices: Object.entries(TEXT_MODES).map(([value, label]) => ({ value, label })),
      },
      {
        type: 'text',
        id: 'pages',
        label: 'Pages',
        hint: 'For example 1-3, 5. Empty means every page.',
        default: '',
        placeholder: 'All pages',
      },
      { type: 'checkbox', id: 'marks', label: 'Page numbers in the text', default: false },
    ],
    process: async ({ name: file, view, values, signal, onProgress }) => {
      const list = parsePages(String(values['pages']), view.numPages);
      if (!list.ok) throw new PdfError(list.message);
      const pages: { number: number; text: string }[] = [];
      for (const [i, number] of list.pages.entries()) {
        signal.throwIfAborted();
        onProgress(i + 1, list.pages.length);
        const page = await view.getPage(number);
        const [, , , top = 0] = page.getViewport({ scale: 1 }).viewBox;
        const { transform } = page.getViewport({ scale: 1 });
        const content = await page.getTextContent();
        const pieces = content.items
          .filter((item): item is TextItem => 'str' in item)
          .map((item): TextPiece => {
            const [a = 1, b = 0, , , e = 0, f = 0] = item.transform as number[];
            const [ta = 1, tb = 0, tc = 0, td = 1, te = 0, tf = 0] = transform as number[];
            // As seen on the screen, also on a turned page. `y` grows upwards.
            return {
              text: item.str,
              x: ta * e + tc * f + te,
              y: top - (tb * e + td * f + tf),
              width: item.width,
              height: item.height || Math.hypot(a, b),
              isLineEnd: item.hasEOL,
            };
          });
        pages.push({
          number,
          text: values['mode'] === 'layout' ? layoutText(pieces) : readingText(pieces),
        });
        page.cleanup();
      }
      if (pages.every((p) => !p.text))
        throw new PdfError('This PDF has no text. Its pages are probably pictures.');
      const text = joinPages(pages, values['marks'] === true);
      const words = text.match(/\S+/g)?.length ?? 0;
      const empty = pages.filter((p) => !p.text).length;
      return {
        files: [{ name: `${baseName(file)}.txt`, blob: new Blob([text], { type: 'text/plain' }) }],
        preview: 'text',
        summary: `${plural(words, 'word')} from ${plural(pages.length, 'page')}`,
        ...(empty ? { notes: [`${plural(empty, 'page')} without text, probably pictures.`] } : {}),
      };
    },
  };
  return <PdfBatchWorkspace config={config} />;
}
