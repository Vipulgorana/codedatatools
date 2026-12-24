import { describe, expect, it } from 'vitest';
import { engine, joinPages, layoutText, readingText, TEXT_CODES, type TextPiece } from './index';

const run = (input: string) => engine(input, undefined, { progress: () => undefined });
const piece = (text: string, x: number, y: number, more: Partial<TextPiece> = {}): TextPiece => ({
  text,
  x,
  y,
  width: text.length * 5,
  height: 10,
  isLineEnd: false,
  ...more,
});

describe('pdf-to-text', () => {
  it('starts new lines and paragraphs where the page does', () => {
    const pieces = [
      piece('Dear', 0, 100),
      piece(' ', 20, 100),
      piece('Ana,', 25, 100, { isLineEnd: true }),
      piece('thank you', 0, 70),
      piece('for the map.', 0, 58),
    ];
    expect(readingText(pieces)).toBe('Dear Ana,\n\nthank you\nfor the map.');
  });

  it('starts a paragraph at the top of the next column', () => {
    const pieces = [piece('left', 0, 20, { isLineEnd: true }), piece('right', 100, 300)];
    expect(readingText(pieces)).toBe('left\n\nright');
  });

  it('keeps columns under each other, whatever the order in the file', () => {
    const text = layoutText([
      piece('30', 200, 88),
      piece('Pencil', 0, 88),
      piece('Article', 0, 100),
      piece('Price', 200, 99),
    ]);
    const [head = '', row = ''] = text.split('\n');
    expect(head.indexOf('Price')).toBe(row.indexOf('30'));
    expect(head).toMatch(/^Article {5,}Price$/);
    expect(layoutText([piece(' ', 0, 0)])).toBe('');
  });

  it('puts words together that a program cut into letters', () => {
    expect(layoutText([piece('W', 0, 0), piece('ord', 5, 0), piece('two', 23, 0)])).toBe(
      'Word two',
    );
  });

  it('joins pages with or without their numbers', () => {
    const pages = [
      { number: 2, text: 'B' },
      { number: 3, text: '' },
      { number: 5, text: 'E' },
    ];
    expect(joinPages(pages, false)).toBe('B\n\nE');
    expect(joinPages(pages, true)).toBe(
      '--- Page 2 ---\n\nB\n\n--- Page 3 ---\n\n--- Page 5 ---\n\nE',
    );
  });

  it('answers for the example of the page and documents every code', () => {
    expect(run('50 700 60 Article\n250 700 40 Pieces').output).toMatch(/^Article +Pieces$/);
    expect(run('nothing').diagnostics[0]?.code).toBe(TEXT_CODES[0]);
  });
});
