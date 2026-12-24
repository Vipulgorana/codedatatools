import {
  FORMATS,
  planNumbers,
  POSITIONS,
  type NumberFormat,
  type NumberPosition,
} from '../../engines/pdf-page-numbers';
import { baseName, plural } from '../../engines/pdf-shared';
import { PdfBatchWorkspace, type PdfBatchConfig } from './PdfBatchWorkspace';
import { pdfBlob, PdfError, runPdf, SIGNATURE_NOTE } from './pdfFiles';

const choicesOf = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

export function PdfNumberer({ name }: { name: string }) {
  const config: PdfBatchConfig = {
    toolName: name,
    toolId: 'add-page-numbers-to-pdf',
    zipName: 'numbered-pdfs',
    options: () => [
      {
        type: 'select',
        id: 'position',
        label: 'Position',
        default: 'bottom-center',
        choices: choicesOf(POSITIONS),
      },
      {
        type: 'select',
        id: 'format',
        label: 'Style',
        default: 'plain',
        choices: choicesOf(FORMATS),
      },
      {
        type: 'text',
        id: 'pages',
        label: 'Pages',
        hint: 'Type 2- to leave out the cover. Empty means every page.',
        default: '',
        placeholder: 'All pages',
      },
      {
        type: 'number',
        id: 'first',
        label: 'Start with',
        hint: 'The number on the first of these pages.',
        default: 1,
        min: 0,
        max: 100_000,
      },
      { type: 'number', id: 'size', label: 'Text size', default: 11, min: 6, max: 36 },
    ],
    process: async ({ name: file, bytes, password, view, values, signal }) => {
      const options = {
        format: values['format'] as NumberFormat,
        position: values['position'] as NumberPosition,
        pages: String(values['pages']),
        first: Math.round(Number(values['first'])),
        size: Number(values['size']),
        color: '#1f2937',
      };
      const plan = planNumbers(view.numPages, options);
      if (!plan.ok) throw new PdfError(plan.message);
      const { files, info } = await runPdf(
        { task: 'numbers', file: { bytes, password }, options },
        signal,
      );
      return {
        files: files.map((f) => ({ name: `${baseName(file)}-numbered.pdf`, blob: pdfBlob(f) })),
        preview: 'pdf',
        summary: `${plural(info.changed ?? 0, 'page')} numbered`,
        ...(info.isSigned ? { notes: [SIGNATURE_NOTE] } : {}),
      };
    },
  };
  return <PdfBatchWorkspace config={config} />;
}
