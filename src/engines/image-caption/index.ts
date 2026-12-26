/** Lines and places of captions on an image. */
import type { Engine } from '../../workspace/contracts';
import { answer, plural, problem, readSettings } from '../settings-shared';

export const IMAGE_CAPTION_CODES = ['CAPTION_NO_TEXT'] as const;

export const CAPTION_STYLES = {
  meme: 'Meme: capitals with an outline',
  plain: 'Plain',
  band: 'On a colored strip',
} as const;
export type CaptionStyle = keyof typeof CAPTION_STYLES;

/** Breaks between words, and inside a word only when it is wider than the line by itself. */
export function wrapText(
  text: string,
  measure: (line: string) => number,
  maxWidth: number,
): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.trim().split(/\s+/).filter(Boolean)) {
    const longer = line ? `${line} ${word}` : word;
    if (measure(longer) <= maxWidth) {
      line = longer;
      continue;
    }
    if (line) lines.push(line);
    line = '';
    for (const letter of word) {
      if (line && measure(line + letter) > maxWidth) {
        lines.push(line);
        line = '';
      }
      line += letter;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export interface Caption {
  text: string;
  /** Middle of the block across, and its top, middle or bottom edge, in percent of the image. */
  x: number;
  y: number;
  anchor: 'top' | 'middle' | 'bottom';
}
export interface Line {
  text: string;
  x: number;
  /** The middle of the line. */
  y: number;
}

export const LINE_HEIGHT = 1.15;

/**
 * `size` is the height of the letters in percent of the shorter side. `measure` gives the width of
 * a line at a letter height of 1. A block that would need more than 45% of the height gets smaller
 * letters.
 */
export function placeCaptions(
  width: number,
  height: number,
  captions: readonly Caption[],
  size: number,
  measure: (line: string) => number,
): { fontSize: number; lines: Line[] }[] {
  const short = Math.min(width, height);
  const edge = short * 0.03;
  return captions
    .filter((c) => c.text.trim())
    .map((c) => {
      let fontSize = Math.max(4, (short * Math.max(1, Math.min(50, size || 1))) / 100);
      const room = width - 2 * edge;
      let lines = wrapText(c.text, (l) => measure(l) * fontSize, room);
      while (lines.length * fontSize * LINE_HEIGHT > height * 0.45 && fontSize > 4) {
        fontSize *= 0.9;
        lines = wrapText(c.text, (l) => measure(l) * fontSize, room);
      }
      const step = fontSize * LINE_HEIGHT;
      const tall = lines.length * step;
      const middle = (width * c.x) / 100;
      const top =
        c.anchor === 'top'
          ? edge
          : c.anchor === 'bottom'
            ? height - edge - tall
            : (height * c.y) / 100 - tall / 2;
      return {
        fontSize,
        lines: lines.map((text, i) => ({ text, x: middle, y: top + step * (i + 0.5) })),
      };
    });
}

/** `image=1200x800`, `top=when the build passes`, `bottom=on a friday`, `size=10`. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const captions: Caption[] = (['top', 'bottom', 'more'] as const).map((id) => ({
    text: o[id] ?? '',
    x: 50,
    y: 50,
    anchor: id === 'more' ? 'middle' : id,
  }));
  if (!captions.some((c) => c.text.trim()))
    return problem('CAPTION_NO_TEXT', 'Type the text for the image first.');
  const [width = 0, height = 0] = (o['image'] ?? '').split('x').map(Number.parseFloat);
  const placed = placeCaptions(
    width,
    height,
    captions,
    Number(o['size'] ?? 10),
    (l) => l.length * 0.5,
  );
  return answer(
    ...placed.map(
      (b) =>
        `${plural(b.lines.length, 'line')} with letters about ${Math.round(b.fontSize)} px high`,
    ),
  );
};
