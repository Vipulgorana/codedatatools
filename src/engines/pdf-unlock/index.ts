/** Says what removing the password changes. `pdf-document` decrypts while it opens the file. */
import type { Engine } from '../../workspace/contracts';
import { answer, pdfProblem, readSettings } from '../pdf-shared';

export const UNLOCK_CODES = [
  'PDF_PASSWORD_NEEDED',
  'PDF_PASSWORD_WRONG',
  'PDF_NOT_A_PDF',
  'PDF_DAMAGED',
] as const;

/** `open=password` or `open=free`, and `typed=yes` when the visitor typed the right password. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  if (o['open'] === 'password' && o['typed'] !== 'yes')
    return pdfProblem('PDF_PASSWORD_NEEDED', 'This PDF needs a password.');
  return answer('Password: removed', 'Limits on printing, copying and changes: removed');
};
