/** Venn diagrams with two or three circles, from lists or from numbers (ADR-096). */
import type { Diagnostic, Engine } from '../../workspace/contracts';
import { utf8ByteLength } from '../../workspace/utf8';
import { textLocation } from '../json-shared/location';
import { el, figure, fitText, px, svgText, textWidth, type SvgNode } from '../svg-draw';
import { drawText, drawTitle, themeFor, type Background } from '../chart-shared/theme';

export const VENN_HARD_BYTES = 1024 * 1024;
const MAX_ITEMS = 20_000;

/** Every message this tool can give; its page explains them. */
export const VENN_CODES = [
  'VENN_NEEDS_TWO',
  'VENN_TOO_MANY_CIRCLES',
  'VENN_TOO_MANY_ITEMS',
  'VENN_TOO_LARGE',
  'VENN_ITEMS_HIDDEN',
] as const;

export interface VennSet {
  name: string;
  items: readonly string[];
}

export interface VennOptions {
  title?: string;
  /** What stands in the circles. `auto` writes the items when they all fit. */
  show?: 'auto' | 'items' | 'counts';
  background?: Background;
  colors?: readonly string[];
  /** Upper and lower case count as the same. */
  ignoreCase?: boolean;
}

/** A part of the diagram. Bit 0 stands for the first circle, and so on. */
export interface Region {
  mask: number;
  label: string;
  items: string[];
  count: number;
}

export interface VennResult {
  svg: string;
  tree: SvgNode;
  hits: SvgNode[];
  name: string;
  regions: Region[];
}

const tidy = (s: string) => s.replace(/\s+/g, ' ').trim();

/** `Only A`, `A and B, not C`, `A, B and C`. */
export function regionLabel(mask: number, names: readonly string[]): string {
  const inside = names.filter((_, i) => mask & (1 << i));
  const outside = names.filter((_, i) => !(mask & (1 << i)));
  if (inside.length === 1) return `Only ${inside[0] ?? ''}`;
  const list = `${inside.slice(0, -1).join(', ')} and ${inside.at(-1) ?? ''}`;
  return outside.length > 0 ? `${list}, not ${outside.join(' or ')}` : list;
}

/** The order people read them in: single circles, pairs, then the middle. */
export const masksFor = (circles: number): number[] =>
  circles === 2 ? [1, 2, 3] : [1, 2, 4, 3, 5, 6, 7];

export function regionsFromLists(sets: readonly VennSet[], ignoreCase: boolean): Region[] {
  const found = new Map<string, { text: string; mask: number }>();
  sets.forEach((set, i) => {
    for (const raw of set.items) {
      const text = tidy(raw);
      if (!text) continue;
      const key = ignoreCase ? text.toLowerCase() : text;
      const entry = found.get(key);
      if (entry) entry.mask |= 1 << i;
      else found.set(key, { text, mask: 1 << i });
    }
  });
  const names = sets.map((s) => s.name);
  return masksFor(sets.length).map((mask) => {
    const items = [...found.values()].filter((e) => e.mask === mask).map((e) => e.text);
    return { mask, label: regionLabel(mask, names), items, count: items.length };
  });
}

export function regionsFromNumbers(names: readonly string[], numbers: readonly number[]): Region[] {
  return masksFor(names.length).map((mask, i) => ({
    mask,
    label: regionLabel(mask, names),
    items: [],
    count: numbers[i] ?? 0,
  }));
}

interface Circle {
  x: number;
  y: number;
  r: number;
}
interface Span {
  from: number;
  to: number;
}

/** The widest free stretch of a region at one height. */
function spanAt(mask: number, circles: readonly Circle[], y: number): Span | null {
  let from = -Infinity;
  let to = Infinity;
  const holes: Span[] = [];
  circles.forEach((c, i) => {
    const h = c.r ** 2 - (y - c.y) ** 2;
    const half = h > 0 ? Math.sqrt(h) : -1;
    if (mask & (1 << i)) {
      from = Math.max(from, half < 0 ? Infinity : c.x - half);
      to = Math.min(to, half < 0 ? -Infinity : c.x + half);
    } else if (half > 0) holes.push({ from: c.x - half, to: c.x + half });
  });
  let free: Span[] = from < to ? [{ from, to }] : [];
  for (const hole of holes)
    free = free.flatMap((s) =>
      [
        { from: s.from, to: Math.min(s.to, hole.from) },
        { from: Math.max(s.from, hole.to), to: s.to },
      ].filter((p) => p.to > p.from),
    );
  return free.reduce<Span | null>((a, b) => (a && a.to - a.from >= b.to - b.from ? a : b), null);
}

interface Placed {
  size: number;
  lines: { text: string; x: number; y: number }[];
}

const GAP = 7;

/** Height of the centre of gravity of a region. */
function centre(spans: readonly (Span | null)[]): number {
  let area = 0;
  let sum = 0;
  spans.forEach((s, y) => {
    const w = s ? s.to - s.from : 0;
    area += w;
    sum += w * y;
  });
  return area ? sum / area : 0;
}

function placeAt(
  texts: readonly string[],
  spans: readonly (Span | null)[],
  top: number,
  size: number,
  cut: boolean,
): Placed | null {
  const step = Math.ceil(size * 1.3);
  const middle = centre(spans) - (texts.length * step) / 2;
  let best: { off: number; start: number } | null = null;
  const line = (start: number, i: number): Span | null => {
    const a = spans[start + i * step];
    const b = spans[start + i * step + Math.ceil(size)];
    if (!a || !b) return null;
    const from = Math.max(a.from, b.from) + GAP;
    const to = Math.min(a.to, b.to) - GAP;
    return to > from ? { from, to } : null;
  };
  for (let start = 0; start + texts.length * step <= spans.length; start += 2) {
    let room = Infinity;
    for (let i = 0; i < texts.length && room >= 0; i++) {
      const s = line(start, i);
      const need = textWidth(texts[i] ?? '', size);
      room = Math.min(room, s ? s.to - s.from - (cut ? Math.min(need, size * 5) : need) : -1);
    }
    const off = Math.abs(start - middle);
    if (room >= 0 && off < (best?.off ?? Infinity)) best = { off, start };
  }
  if (!best) return null;
  const { start } = best;
  return {
    size,
    lines: texts.flatMap((text, i) => {
      const s = line(start, i);
      if (!s) return [];
      const shown = cut ? fitText(text, s.to - s.from, size) : text;
      return [{ text: shown, x: (s.from + s.to) / 2, y: top + start + i * step + size * 0.85 }];
    }),
  };
}

const SIZES = [18, 16, 15, 14, 13, 12];

function placeSome(items: readonly string[], spans: readonly (Span | null)[], top: number): Placed {
  let low = 0;
  let high = Math.min(items.length - 1, 60);
  let best: Placed = { size: 12, lines: [] };
  while (low <= high) {
    const n = (low + high) >> 1;
    const placed = placeAt(
      [...items.slice(0, n), `+ ${(items.length - n).toLocaleString('en-US')} more`],
      spans,
      top,
      12,
      true,
    );
    if (placed) {
      best = placed;
      low = n + 1;
    } else high = n - 1;
  }
  return best;
}

export function drawVenn(
  names: readonly string[],
  regions: readonly Region[],
  options: VennOptions,
): { tree: SvgNode; hidden: boolean } {
  const theme = themeFor(options.background ?? 'white');
  const three = names.length === 3;
  const width = 960;
  const title = drawTitle(options.title ?? '', width, theme);
  const top = title.bottom + 34;
  const r = 225;
  const d = 262;
  const drop = (d * Math.sqrt(3)) / 2;
  const cx = width / 2;
  const circles: Circle[] = [
    { x: cx - d / 2, y: top + r, r },
    { x: cx + d / 2, y: top + r, r },
    ...(three ? [{ x: cx, y: top + r + drop, r }] : []),
  ];
  const bottom = top + 2 * r + (three ? drop + 34 : 0);
  const height = Math.ceil(bottom + 24);
  const colorOf = (i: number) => {
    const own = options.colors?.[i] ?? '';
    return /^#[0-9a-f]{6}$/i.test(own) ? own : (theme.colors[i] ?? theme.other);
  };
  const spansOf = (mask: number) =>
    Array.from({ length: Math.ceil(bottom - top) }, (_, y) => spanAt(mask, circles, top + y));

  const placed = regions.map((region) => {
    const spans = spansOf(region.mask);
    return { region, spans };
  });
  // One size for the whole picture, so that no part looks more important.
  const size = SIZES.find((s) =>
    placed.every((p) => placeAt(p.region.items, p.spans, top, s, false)),
  );
  const place = (p: (typeof placed)[number]) =>
    placeAt(p.region.items, p.spans, top, size ?? 12, !size);
  const show = options.show ?? 'auto';
  const asCounts =
    show === 'counts' ||
    regions.every((g) => g.items.length === 0) ||
    (show === 'auto' && placed.some((p) => p.region.items.length > 12 && !place(p)));
  let hidden = asCounts && show === 'auto' && regions.some((g) => g.items.length > 0);

  const nodes: SvgNode[] = [...title.nodes];
  circles.forEach((c, i) =>
    nodes.push(
      el('circle', {
        cx: px(c.x),
        cy: px(c.y),
        r,
        fill: colorOf(i),
        'fill-opacity': 0.26,
        stroke: colorOf(i),
        'stroke-width': 2,
      }),
    ),
  );
  names.forEach((name, i) => {
    const c = circles[i];
    if (!c) return;
    const x = i === 2 ? c.x : c.x + (i === 0 ? -50 : 50);
    nodes.push(
      drawText(fitText(name, 380, 18, true), x, i === 2 ? c.y + r + 26 : top - 12, theme.ink, {
        'text-anchor': 'middle',
        'font-size': 18,
        'font-weight': 'bold',
      }),
    );
  });
  for (const part of placed) {
    const { region, spans } = part;
    let block: Placed;
    if (asCounts) {
      const text = region.count.toLocaleString('en-US');
      const large = [30, 24, 18, 14].find((s) => placeAt([text], spans, top, s, false)) ?? 12;
      block = placeAt([text], spans, top, large, true) ?? { size: large, lines: [] };
    } else {
      const all = place(part);
      block = all ?? placeSome(region.items, spans, top);
      hidden ||= !all;
    }
    for (const line of block.lines)
      nodes.push(
        drawText(line.text, line.x, line.y, theme.ink, {
          'text-anchor': 'middle',
          'font-size': block.size,
          ...(asCounts && { 'font-weight': 'bold' }),
        }),
      );
  }
  const label = options.title?.trim() || `Venn diagram: ${names.join(', ')}`;
  return { tree: figure({ width, height }, label, theme.background, nodes), hidden };
}

export function vennResult(
  names: readonly string[],
  regions: Region[],
  options: VennOptions,
): { result: VennResult; hidden: boolean } {
  const { tree, hidden } = drawVenn(names, regions, options);
  const name = options.title?.trim() || `Venn diagram ${names.join(' ')}`;
  return { result: { svg: svgText(tree), tree, hits: [], name, regions }, hidden };
}

/** One block for each circle: its name on the first line, then one item on each line. */
export function parseSets(input: string): VennSet[] {
  return input
    .replace(/^\uFEFF/, '')
    .split(/\r\n?|\n/)
    .reduce<string[][]>(
      (blocks, line) => {
        if (tidy(line) === '') blocks.push([]);
        else blocks.at(-1)?.push(tidy(line));
        return blocks;
      },
      [[]],
    )
    .filter((b) => b.length > 0)
    .map(([first = '', ...items]) => ({ name: first.replace(/:$/, ''), items }));
}

export const engine: Engine<VennOptions | undefined> = (input, options = {}) => {
  const diagnostics: Diagnostic[] = [];
  const fail = (code: string, message: string) => {
    diagnostics.push({ severity: 'error', code, message, ...textLocation(input, 0) });
    return { ok: false, diagnostics };
  };
  const inputBytes = utf8ByteLength(input);
  if (inputBytes > VENN_HARD_BYTES)
    return fail('VENN_TOO_LARGE', 'The lists are larger than 1 MB.');
  const sets = parseSets(input);
  if (sets.length < 2) return fail('VENN_NEEDS_TWO', 'A Venn diagram needs two or three lists.');
  if (sets.length > 3)
    return fail(
      'VENN_TOO_MANY_CIRCLES',
      'Only two or three circles can show every overlap. Leave out a list.',
    );
  if (sets.reduce((n, s) => n + s.items.length, 0) > MAX_ITEMS)
    return fail('VENN_TOO_MANY_ITEMS', 'The lists have more than 20,000 lines together.');
  const names = sets.map((s, i) => s.name || `List ${i + 1}`);
  const regions = regionsFromLists(
    sets.map((s, i) => ({ ...s, name: names[i] ?? '' })),
    options.ignoreCase ?? true,
  );
  const { result, hidden } = vennResult(names, regions, options);
  if (hidden)
    diagnostics.push({
      severity: 'info',
      code: 'VENN_ITEMS_HIDDEN',
      message:
        'Not every item fits into the circles. All of them are in the lists below the picture.',
      ...textLocation(input, 0),
    });
  return {
    ok: true,
    output: regions.map((g) => [`${g.label} (${g.count}):`, ...g.items].join('\n')).join('\n\n'),
    diagnostics,
    stats: { inputBytes, outputBytes: utf8ByteLength(result.svg) },
    data: result,
  };
};
