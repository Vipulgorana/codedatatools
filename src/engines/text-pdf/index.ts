import type { Engine, EngineResult } from '../../workspace/contracts';

export const TEXT_PDF_CODES = [
  'TEXTPDF_EMPTY_INPUT',
  'TEXTPDF_TOO_LARGE',
  'TEXTPDF_UNSUPPORTED_CHARACTER',
] as const;
type Code = (typeof TEXT_PDF_CODES)[number];
export const MAX_CHARS = 500_000;

export const PAGES = { a4: [595.28, 841.89], letter: [612, 792] } as const;

export interface TextPdfOptions {
  page?: keyof typeof PAGES;
  font?: 'sans' | 'serif' | 'mono';
  size?: number;
}

/** Characters of the Windows-1252 set, which the built-in fonts of PDF can write. */
const WIN_ANSI = /^[\n\t -~\u00a0-\u00ff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]*$/;

/** Cuts lines at spaces so that each fits, measured by `width`; a longer word is cut anywhere. */
export function wrap(text: string, max: number, width: (s: string) => number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.replace(/\r\n?/g, '\n').replace(/\t/g, '    ').split('\n')) {
    let line = '';
    for (const word of paragraph.split(/(?<= )/)) {
      if (width((line + word).trimEnd()) <= max) {
        line += word;
        continue;
      }
      if (line) lines.push(line.trimEnd());
      line = word;
      while (width(line.trimEnd()) > max) {
        let cut = line.length - 1;
        while (cut > 1 && width(line.slice(0, cut)) > max) cut--;
        lines.push(line.slice(0, cut));
        line = line.slice(cut);
      }
    }
    lines.push(line.trimEnd());
  }
  return lines;
}

/** Checks the text; the file itself is written by `write.ts`. */
export const engine: Engine<TextPdfOptions | undefined> = (input): EngineResult => {
  const fail = (code: Code, message: string): EngineResult => ({
    ok: false,
    diagnostics: [{ severity: 'error', code, message, line: 1, column: 1, offset: 0 }],
  });
  const text = input.replace(/\r\n?/g, '\n');
  if (text.trim() === '') return fail('TEXTPDF_EMPTY_INPUT', 'Type or paste some text.');
  if (text.length > MAX_CHARS) return fail('TEXTPDF_TOO_LARGE', 'Use 500,000 characters or fewer.');
  if (!WIN_ANSI.test(text)) {
    const bad = Array.from(text).find((c) => !WIN_ANSI.test(c)) ?? '';
    return fail(
      'TEXTPDF_UNSUPPORTED_CHARACTER',
      `The built-in PDF fonts cannot write “${bad}”. Markdown to PDF prints any script.`,
    );
  }
  return { ok: true, output: `${text.length} characters`, diagnostics: [] };
};
