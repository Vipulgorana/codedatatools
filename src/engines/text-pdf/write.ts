import { PDFDocument, StandardFonts } from '@cantoo/pdf-lib';
import { PAGES, wrap, type TextPdfOptions } from './index';

const FONTS = {
  sans: StandardFonts.Helvetica,
  serif: StandardFonts.TimesRoman,
  mono: StandardFonts.Courier,
} as const;
const MARGIN = 56;

/** Lays the text out on pages with a built-in font. The text must have passed `engine`. */
export async function writeTextPdf(text: string, options: TextPdfOptions = {}) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(FONTS[options.font ?? 'sans']);
  const size = options.size ?? 11;
  const [width, height] = PAGES[options.page ?? 'a4'];
  const lineHeight = size * 1.4;
  const lines = wrap(text, width - 2 * MARGIN, (s) => font.widthOfTextAtSize(s, size));
  const perPage = Math.floor((height - 2 * MARGIN) / lineHeight);
  for (let start = 0; start < lines.length; start += perPage) {
    const page = doc.addPage([width, height]);
    lines.slice(start, start + perPage).forEach((line, i) => {
      if (line)
        page.drawText(line, { x: MARGIN, y: height - MARGIN - size - i * lineHeight, size, font });
    });
  }
  return { bytes: await doc.save(), pages: doc.getPageCount() };
}
