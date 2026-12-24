import { baseName, plural } from '../../engines/pdf-shared';
import { PAPERS, SHEETS, type Paper, type SheetKind } from '../../engines/pdf-sheet';
import { PdfBatchWorkspace, type PdfBatchConfig } from './PdfBatchWorkspace';
import { pdfBlob, runPdf } from './pdfFiles';

export function PdfSheetMaker({ name }: { name: string }) {
  const config: PdfBatchConfig = {
    toolName: name,
    toolId: 'pdf-pages-per-sheet',
    zipName: 'pdf-sheets',
    options: (values) => [
      {
        type: 'select',
        id: 'kind',
        label: 'On one sheet',
        default: '2',
        choices: Object.entries(SHEETS).map(([value, label]) => ({ value, label })),
      },
      {
        type: 'select',
        id: 'paper',
        label: 'Paper',
        default: 'a4',
        choices: Object.entries(PAPERS).map(([value, { label }]) => ({ value, label })),
      },
      ...(['4', '6', '9', '16'].includes(String(values['kind']))
        ? [
            {
              type: 'select' as const,
              id: 'order',
              label: 'Order',
              default: 'across',
              choices: [
                { value: 'across', label: 'Row by row' },
                { value: 'down', label: 'Column by column' },
              ],
            },
          ]
        : []),
      { type: 'checkbox', id: 'border', label: 'Line around pages', default: false },
    ],
    process: async ({ name: file, bytes, password, view, values, signal }) => {
      const kind = values['kind'] as SheetKind;
      const options = {
        kind,
        paper: values['paper'] as Paper,
        isDown: values['order'] === 'down',
        border: values['border'] === true,
      };
      const { files, info } = await runPdf(
        { task: 'sheets', file: { bytes, password }, options },
        signal,
      );
      const isBooklet = kind === 'booklet';
      return {
        files: files.map((f) => ({
          name: `${baseName(file)}-${isBooklet ? 'booklet' : `${kind}-per-sheet`}.pdf`,
          blob: pdfBlob(f),
        })),
        preview: 'pdf',
        summary: isBooklet
          ? `${plural(view.numPages, 'page')} on ${plural(info.pages / 2, 'sheet')} of paper`
          : `${plural(view.numPages, 'page')} on ${plural(info.pages, 'sheet')}`,
        ...(isBooklet
          ? { notes: ['Print on both sides and choose “flip on short edge”. Then fold the stack.'] }
          : {}),
      };
    },
  };
  return <PdfBatchWorkspace config={config} />;
}
