import { baseName, plural } from '../../engines/pdf-shared';
import { PdfBatchWorkspace, type PdfBatchConfig } from './PdfBatchWorkspace';
import { pdfBlob, runPdf, SIGNATURE_NOTE } from './pdfFiles';

export function PdfFlattener({ name }: { name: string }) {
  const config: PdfBatchConfig = {
    toolName: name,
    toolId: 'flatten-pdf',
    zipName: 'flattened-pdfs',
    sampleHasForm: true,
    waitsFor: (values) =>
      values['fields'] || values['comments'] ? null : 'Choose form fields, comments or both.',
    options: () => [
      {
        type: 'checkbox',
        id: 'fields',
        label: 'Form fields',
        hint: 'What was typed stays visible and can no longer be changed.',
        default: true,
      },
      {
        type: 'checkbox',
        id: 'comments',
        label: 'Comments',
        hint: 'Marked text, drawings and stamps. The text in the window of a note is left out.',
        default: true,
      },
    ],
    process: async ({ name: file, bytes, password, values, signal }) => {
      const options = {
        fields: values['fields'] === true,
        comments: values['comments'] === true,
      };
      const { files, info } = await runPdf(
        { task: 'flatten', file: { bytes, password }, options },
        signal,
      );
      const [fields, comments] = [info.changed ?? 0, info.comments ?? 0];
      return {
        files: files.map((f) => ({ name: `${baseName(file)}-flat.pdf`, blob: pdfBlob(f) })),
        preview: 'pdf',
        summary:
          fields + comments === 0
            ? 'There are no form fields or comments of this kind, so nothing looks different.'
            : `Now part of the pages: ${plural(fields, 'form field')}, ${plural(comments, 'comment')}`,
        ...(info.isSigned ? { notes: [SIGNATURE_NOTE] } : {}),
      };
    },
  };
  return <PdfBatchWorkspace config={config} />;
}
