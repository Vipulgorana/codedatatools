import { CIPHERS, passwordProblem, type Cipher } from '../../engines/pdf-protect';
import { baseName } from '../../engines/pdf-shared';
import { PdfBatchWorkspace, type PdfBatchConfig } from './PdfBatchWorkspace';
import { pdfBlob, runPdf } from './pdfFiles';

export function PdfProtector({ name }: { name: string }) {
  const config: PdfBatchConfig = {
    toolName: name,
    toolId: 'protect-pdf',
    zipName: 'protected-pdfs',
    sampleValues: { password: 'coast-train-1864' },
    waitsFor: (values) =>
      passwordProblem(String(values['password']), values['cipher'] as Cipher)?.message ?? null,
    options: () => [
      {
        type: 'text',
        id: 'password',
        label: 'Password',
        hint: 'Shown as you type, so that you notice a typing mistake. It can’t be recovered.',
        default: '',
      },
      {
        type: 'select',
        id: 'cipher',
        label: 'Encryption',
        hint: 'AES-256 needs Acrobat 9 or another reader from 2010 or later.',
        default: 'AES-256',
        choices: Object.entries(CIPHERS).map(([value, label]) => ({ value, label })),
      },
      { type: 'checkbox', id: 'print', label: 'Allow printing', default: true },
      { type: 'checkbox', id: 'copy', label: 'Allow copying text', default: true },
      { type: 'checkbox', id: 'change', label: 'Allow changes', default: true },
    ],
    process: async ({ name: file, bytes, password, values, signal }) => {
      const secret = String(values['password']);
      const { files, info } = await runPdf(
        {
          task: 'protect',
          file: { bytes, password },
          options: {
            password: secret,
            cipher: values['cipher'] as Cipher,
            allowPrinting: Boolean(values['print']),
            allowCopying: Boolean(values['copy']),
            allowChanges: Boolean(values['change']),
          },
        },
        signal,
      );
      return {
        files: files.map((f) => ({ name: `${baseName(file)}-protected.pdf`, blob: pdfBlob(f) })),
        preview: 'pdf',
        password: secret,
        summary: 'Protected. The new file opens only with the password.',
        notes: [
          ...(password ? ['The old password is replaced.'] : []),
          ...(info.isSigned
            ? ['The digital signature in this file is no longer valid in the new one.']
            : []),
        ],
      };
    },
  };
  return <PdfBatchWorkspace config={config} />;
}
