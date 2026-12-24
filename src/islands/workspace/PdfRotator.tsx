import { planRotation, TURNS, WHICH, type Which } from '../../engines/pdf-rotate';
import { baseName, plural } from '../../engines/pdf-shared';
import { PdfBatchWorkspace, type PdfBatchConfig } from './PdfBatchWorkspace';
import { pdfBlob, PdfError, runPdf, SIGNATURE_NOTE } from './pdfFiles';

const choicesOf = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

export function PdfRotator({ name }: { name: string }) {
  const config: PdfBatchConfig = {
    toolName: name,
    toolId: 'rotate-pdf',
    zipName: 'rotated-pdfs',
    waitsFor: (values) =>
      values['which'] === 'list' && !String(values['pages'] ?? '').trim()
        ? 'Type the pages first, for example 2, 5-7.'
        : null,
    options: (values) => [
      {
        type: 'select',
        id: 'turn',
        label: 'Turn',
        default: '90',
        // Numbers as keys come out sorted, which would put "Upside down" in the middle.
        choices: (['90', '270', '180'] as const).map((value) => ({ value, label: TURNS[value] })),
      },
      { type: 'select', id: 'which', label: 'Which', default: 'all', choices: choicesOf(WHICH) },
      ...(values['which'] === 'list'
        ? [
            {
              type: 'text' as const,
              id: 'pages',
              label: 'Pages',
              default: '',
              placeholder: '2, 5-7',
            },
          ]
        : []),
    ],
    process: async ({ name: file, bytes, password, view, values, signal }) => {
      const shapes = [];
      for (let number = 1; number <= view.numPages; number++) {
        const { width, height } = (await view.getPage(number)).getViewport({ scale: 1 });
        shapes.push({ width, height });
      }
      const plan = planRotation(shapes, values['which'] as Which, String(values['pages'] ?? ''));
      if (!plan.ok) throw new PdfError(plan.message);
      if (plan.pages.length === 0) throw new PdfError('No page of this PDF has that shape.');
      const rotate = Number(values['turn']);
      const chosen = new Set(plan.pages);
      const { files, info } = await runPdf(
        {
          task: 'assemble',
          files: [{ bytes, password }],
          picks: shapes.map((_, i) => ({
            source: 0,
            page: i,
            ...(chosen.has(i + 1) ? { rotate } : {}),
          })),
        },
        signal,
      );
      return {
        files: files.map((f) => ({ name: `${baseName(file)}-rotated.pdf`, blob: pdfBlob(f) })),
        preview: 'pdf',
        summary: `${plural(plan.pages.length, 'page')} turned`,
        ...(info.isSigned ? { notes: [SIGNATURE_NOTE] } : {}),
      };
    },
  };
  return <PdfBatchWorkspace config={config} />;
}
