/** What can be wrong with a PDF file that someone opens, in words for the visitor. */
export type PdfProblemCode =
  'PDF_NOT_A_PDF' | 'PDF_DAMAGED' | 'PDF_PASSWORD_NEEDED' | 'PDF_PASSWORD_WRONG';

export const PDF_PROBLEMS: Record<PdfProblemCode, string> = {
  PDF_NOT_A_PDF: 'This is not a PDF file.',
  PDF_DAMAGED: 'This PDF could not be read. The file may be damaged or cut off.',
  PDF_PASSWORD_NEEDED: 'This PDF needs a password.',
  PDF_PASSWORD_WRONG: 'That is not the password of this PDF.',
};
