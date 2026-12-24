import { baseName } from '../../engines/pdf-shared';
import { PdfBatchWorkspace, type PdfBatchConfig } from './PdfBatchWorkspace';
import { pdfBlob, runPdf } from './pdfFiles';

export function PdfUnlocker({ name }: { name: string }) {
  const config: PdfBatchConfig = {
    toolName: name,
    toolId: 'unlock-pdf',
    zipName: 'unlocked-pdfs',
    samplePassword: 'trip',
    options: () => [],
    process: async ({ name: file, bytes, password, view, signal }) => {
      const permissions = await view.getPermissions();
      const { files, info } = await runPdf({ task: 'unlock', file: { bytes, password } }, signal);
      const isFree = !password && permissions === null;
      return {
        files: files.map((f) => ({ name: `${baseName(file)}-unlocked.pdf`, blob: pdfBlob(f) })),
        preview: 'pdf',
        summary: isFree
          ? 'This PDF had no password and no limits, so there was nothing to remove.'
          : password
            ? 'The password is removed. The new file opens for everyone.'
            : 'The limits on printing, copying or changes are removed.',
        ...(info.isSigned
          ? { notes: ['The digital signature in this file is no longer valid in the new one.'] }
          : {}),
      };
    },
  };
  return <PdfBatchWorkspace config={config} />;
}
