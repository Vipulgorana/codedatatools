import { baseName, plural } from '../../engines/pdf-shared';
import {
  LAYOUTS,
  MAX_WATERMARK_LENGTH,
  SIZES,
  watermarkProblem,
  type WatermarkLayout,
  type WatermarkSize,
} from '../../engines/pdf-watermark';
import { PdfBatchWorkspace, type PdfBatchConfig } from './PdfBatchWorkspace';
import { pdfBlob, PdfError, runPdf, SIGNATURE_NOTE } from './pdfFiles';

const choicesOf = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));
const COLORS = { '#64748b': 'Gray', '#dc2626': 'Red', '#2563eb': 'Blue', '#000000': 'Black' };

export function PdfWatermarker({ name }: { name: string }) {
  const config: PdfBatchConfig = {
    toolName: name,
    toolId: 'watermark-pdf',
    zipName: 'watermarked-pdfs',
    sampleValues: { text: 'DRAFT' },
    waitsFor: (values) =>
      String(values['text']).trim() ? null : 'Type the text of the watermark first.',
    options: () => [
      { type: 'text', id: 'text', label: 'Text', default: '', placeholder: 'DRAFT' },
      {
        type: 'select',
        id: 'layout',
        label: 'Direction',
        default: 'diagonal',
        choices: choicesOf(LAYOUTS),
      },
      { type: 'select', id: 'size', label: 'Size', default: 'medium', choices: choicesOf(SIZES) },
      {
        type: 'select',
        id: 'color',
        label: 'Color',
        default: '#64748b',
        choices: choicesOf(COLORS),
      },
      {
        type: 'number',
        id: 'opacity',
        label: 'Strength (%)',
        hint: '100 hides what is under the text.',
        default: 25,
        min: 5,
        max: 100,
        step: 5,
      },
      {
        type: 'text',
        id: 'pages',
        label: 'Pages',
        hint: 'For example 1 or 2-5. Empty means every page.',
        default: '',
        placeholder: 'All pages',
      },
    ],
    process: async ({ name: file, bytes, password, view, values, signal }) => {
      const options = {
        text: String(values['text']).slice(0, MAX_WATERMARK_LENGTH),
        layout: values['layout'] as WatermarkLayout,
        size: values['size'] as WatermarkSize,
        color: String(values['color']),
        opacity: Number(values['opacity']),
        pages: String(values['pages']),
      };
      const problem = watermarkProblem(options.text, options.pages, view.numPages);
      if (problem) throw new PdfError(problem.message);
      const { files, info } = await runPdf(
        { task: 'watermark', file: { bytes, password }, options },
        signal,
      );
      return {
        files: files.map((f) => ({ name: `${baseName(file)}-watermark.pdf`, blob: pdfBlob(f) })),
        preview: 'pdf',
        summary: `Watermark on ${plural(info.changed ?? 0, 'page')}`,
        ...(info.isSigned ? { notes: [SIGNATURE_NOTE] } : {}),
      };
    },
  };
  return <PdfBatchWorkspace config={config} />;
}
