import { formatBytes } from '../../workspace/format';
import type { Engine, EngineResult } from '../../workspace/contracts';

export const BASE64_PDF_CODES = [
  'B64PDF_EMPTY_INPUT',
  'B64PDF_TOO_LARGE',
  'B64PDF_INVALID',
  'B64PDF_NOT_PDF',
] as const;
type Code = (typeof BASE64_PDF_CODES)[number];
export const MAX_CHARS = 25_000_000;

export interface Base64PdfData {
  bytes: Uint8Array<ArrayBuffer>;
  version: string;
}

/** Input: Base64 of a PDF, with or without a `data:` prefix, line breaks or URL-safe signs. */
export const engine: Engine = (input): EngineResult => {
  const fail = (code: Code, message: string): EngineResult => ({
    ok: false,
    diagnostics: [{ severity: 'error', code, message, line: 1, column: 1, offset: 0 }],
  });
  if (input.trim() === '') return fail('B64PDF_EMPTY_INPUT', 'Paste the Base64 text of a PDF.');
  if (input.length > MAX_CHARS)
    return fail('B64PDF_TOO_LARGE', `The text is larger than ${formatBytes(MAX_CHARS)}.`);
  const clean = input
    .trim()
    .replace(/^data:[^,]*,/, '')
    .replace(/["'\s]/g, '')
    .replaceAll('-', '+')
    .replaceAll('_', '/')
    .replace(/=+$/, '');
  if (!/^[A-Za-z0-9+/]+$/.test(clean) || clean.length % 4 === 1)
    return fail('B64PDF_INVALID', 'This is not complete Base64 text.');
  const binary = atob(clean);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  const header = /%PDF-(\d\.\d)/.exec(binary.slice(0, 1024));
  if (!header)
    return fail('B64PDF_NOT_PDF', 'The text decodes, but the file it holds is not a PDF.');
  const version = header[1] ?? '';
  return {
    ok: true,
    output: `PDF ${version}, ${bytes.length.toLocaleString('en-US')} bytes`,
    data: { bytes, version } satisfies Base64PdfData,
    diagnostics: [],
  };
};
