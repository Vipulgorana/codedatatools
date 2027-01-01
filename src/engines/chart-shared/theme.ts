import type { SvgNode } from '../svg-draw';
import { el, px, textWidth, fitText, wrapText } from '../svg-draw';

/** Checked for color blindness in this order; a ninth color would look like one of the eight. */
export const LIGHT_COLORS = [
  '#257de0',
  '#f47230',
  '#00b894',
  '#f2a600',
  '#ee7fac',
  '#008a17',
  '#6a4ce2',
  '#ec4647',
] as const;
export const DARK_COLORS = [
  '#338ced',
  '#e76624',
  '#00a888',
  '#d28e05',
  '#e24d8b',
  '#0aac23',
  '#9887ef',
  '#eb6263',
] as const;

export type Background = 'white' | 'transparent' | 'dark';
export type Shape = 'wide' | 'standard' | 'square';

export interface Theme {
  background: string | null;
  /** Behind markers and between fills. */
  surface: string;
  ink: string;
  quiet: string;
  grid: string;
  axis: string;
  other: string;
  colors: readonly string[];
}

export function themeFor(background: Background): Theme {
  if (background === 'dark')
    return {
      background: '#191919',
      surface: '#191919',
      ink: '#efefef',
      quiet: '#b0b0b0',
      grid: '#343434',
      axis: '#6e6e6e',
      other: '#8a8a8a',
      colors: DARK_COLORS,
    };
  return {
    background: background === 'white' ? '#ffffff' : null,
    surface: '#ffffff',
    ink: '#191919',
    quiet: '#5c5c5c',
    grid: '#e4e4e4',
    axis: '#8c8c8c',
    other: '#9a9a9a',
    colors: LIGHT_COLORS,
  };
}

export interface Size {
  width: number;
  height: number;
}
export const SIZES: Record<Shape, Size> = {
  wide: { width: 960, height: 540 },
  standard: { width: 800, height: 600 },
  square: { width: 720, height: 720 },
};

export const EDGE = 24;
export const TITLE_SIZE = 20;
export const LABEL_SIZE = 14;

export function drawText(
  text: string,
  x: number,
  y: number,
  fill: string,
  more: Record<string, string | number | undefined> = {},
): SvgNode {
  return el('text', { x: px(x), y: px(y), fill, 'font-size': LABEL_SIZE, ...more }, text);
}

/** The title, and the height it takes. */
export function drawTitle(
  title: string,
  width: number,
  theme: Theme,
): { nodes: SvgNode[]; bottom: number } {
  const lines = title.trim() ? wrapText(title, (width - 2 * EDGE) / 1.07, TITLE_SIZE, 2) : [];
  return {
    nodes: lines.map((line, i) =>
      drawText(line, EDGE, EDGE + 16 + i * 26, theme.ink, {
        'font-size': TITLE_SIZE,
        'font-weight': 'bold',
      }),
    ),
    bottom: lines.length > 0 ? EDGE + lines.length * 26 + 8 : EDGE,
  };
}

/** One row of names with color squares, or several when they do not fit. */
export function drawLegend(
  items: readonly { name: string; color: string; mark?: (x: number, y: number) => SvgNode }[],
  width: number,
  top: number,
  theme: Theme,
): { nodes: SvgNode[]; bottom: number } {
  const nodes: SvgNode[] = [];
  let x = EDGE;
  let y = top;
  for (const item of items) {
    const name = fitText(item.name, 220, LABEL_SIZE);
    const w = 18 + textWidth(name, LABEL_SIZE) + 20;
    if (x > EDGE && x + w > width - EDGE) {
      x = EDGE;
      y += 22;
    }
    nodes.push(
      item.mark?.(x + 6, y + 6) ??
        el('rect', { x: px(x), y, width: 12, height: 12, rx: 3, fill: item.color }),
      drawText(name, x + 18, y + 11, theme.ink),
    );
    x += w;
  }
  return { nodes, bottom: y + 30 };
}

/** Black or white, whichever is easier to read on a color. */
export function inkOn(color: string): string {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
    const c = parseInt(color.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (l + 0.05) >= (l + 0.05) / 0.0627 ? '#ffffff' : '#111111';
}
