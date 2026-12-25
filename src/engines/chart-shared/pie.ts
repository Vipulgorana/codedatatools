/** Pie and donut charts. */
import { el, figure, fitText, px, textWidth, type SvgNode } from '../svg-draw';
import type { ChartData, Report } from './data';
import { showValue } from './numbers';
import {
  drawText,
  drawTitle,
  EDGE,
  inkOn,
  LABEL_SIZE,
  SIZES,
  type Shape,
  type Theme,
} from './theme';

export type SliceLabels = 'percent' | 'value' | 'names' | 'none';

export interface PieOptions {
  title: string;
  shape: Shape;
  donut: boolean;
  sliceLabels: SliceLabels;
  sort: 'none' | 'desc' | 'asc' | 'name';
}

export interface Slice {
  name: string;
  value: number;
  color: string;
}

export const MAX_SLICES = 8;

/** Percentages with one decimal that add up to 100, by the largest remainder. */
export function shares(values: readonly number[]): number[] {
  const total = values.reduce((a, b) => a + b, 0);
  const exact = values.map((v) => (v / total) * 1000);
  const out = exact.map(Math.floor);
  const missing = 1000 - out.reduce((a, b) => a + b, 0);
  exact
    .map((v, i) => ({ i, rest: v - Math.floor(v) }))
    .sort((a, b) => b.rest - a.rest)
    .slice(0, missing)
    .forEach(({ i }) => (out[i] = (out[i] ?? 0) + 1));
  return out.map((v) => v / 10);
}

export function drawPie(
  data: ChartData,
  options: PieOptions,
  theme: Theme,
  picked: (name: string) => string | undefined,
  report: Report,
): { chart: SvgNode; hits: SvgNode[]; slices: Slice[] } | null {
  const s = data.series[0];
  if (!s) return null;
  let all = data.labels.flatMap((name, i) => {
    const value = s.values[i] ?? null;
    return value === null ? [] : [{ name: name || '(empty)', value, color: '' }];
  });
  const negative = all.filter((p) => p.value < 0).length;
  if (negative > 0) {
    report(
      'warning',
      'CHART_NEGATIVE_SLICES',
      `A slice cannot be smaller than nothing: ${negative} negative ${negative === 1 ? 'value was' : 'values were'} left out. A bar chart can show them.`,
    );
  }
  all = all.filter((p) => p.value > 0);
  if (all.length === 0) {
    report('error', 'CHART_NO_NUMBERS', 'A pie chart needs at least one value above zero.', 0);
    return null;
  }
  const names = new Intl.Collator('en', { numeric: true });
  if (options.sort !== 'none')
    all.sort((a, b) =>
      options.sort === 'name'
        ? names.compare(a.name, b.name)
        : (a.value - b.value) * (options.sort === 'desc' ? -1 : 1),
    );
  let slices: Slice[] = all;
  if (all.length > MAX_SLICES) {
    const large = new Set([...all].sort((a, b) => b.value - a.value).slice(0, MAX_SLICES - 1));
    const rest = all.filter((p) => !large.has(p));
    slices = [
      ...all.filter((p) => large.has(p)),
      {
        name: `Other (${rest.length})`,
        value: rest.reduce((sum, p) => sum + p.value, 0),
        color: theme.other,
      },
    ];
    report(
      'info',
      'CHART_SMALL_SLICES',
      `The ${rest.length} smallest slices are drawn as one, "Other". The table lists every row.`,
    );
  }
  slices = slices.map((p, i) => ({
    ...p,
    color: picked(p.name) ?? (p.color || (theme.colors[i] ?? theme.other)),
  }));
  const part = shares(slices.map((p) => p.value));
  const percentText = (i: number) => `${part[i] ?? 0}%`;

  const size = SIZES[options.shape];
  const { width, height } = size;
  const title = drawTitle(options.title, width, theme);
  const nodes: SvgNode[] = [...title.nodes];
  const top = title.bottom + 8;
  const outside = options.sliceLabels === 'names';
  const legendWidth = outside ? 0 : Math.min(width * 0.42, 340);
  const longest = slices.reduce(
    (max, p, i) => Math.max(max, textWidth(`${p.name} ${percentText(i)}`, LABEL_SIZE)),
    0,
  );
  const labelRoom = Math.min(longest + 50, width * 0.3);
  const roomX = width - 2 * EDGE - legendWidth - (outside ? 2 * labelRoom : 24);
  const radius = Math.min(roomX, height - top - EDGE - (outside ? 40 : 0)) / 2;
  const cx = outside ? width / 2 : EDGE + (width - 2 * EDGE - legendWidth) / 2;
  const cy = top + (height - EDGE - top) / 2;
  const hole = options.donut ? radius * 0.58 : 0;
  const total = slices.reduce((sum, p) => sum + p.value, 0);
  const hits: SvgNode[] = [];
  const outer: { side: 1 | -1; y: number; x: number; ex: number; text: string }[] = [];
  let angle = -Math.PI / 2;
  slices.forEach((p, i) => {
    const turn = (p.value / total) * 2 * Math.PI;
    const from = angle;
    const to = angle + turn;
    angle = to;
    const at = (r: number, a: number) => `${px(cx + r * Math.cos(a))} ${px(cy + r * Math.sin(a))}`;
    const big = turn > Math.PI ? 1 : 0;
    const full = slices.length === 1;
    const half = from + Math.PI;
    const ring = (r: number, sweep: 0 | 1) =>
      `M${at(r, from)}A${px(r)} ${px(r)} 0 0 ${sweep} ${at(r, half)}A${px(r)} ${px(r)} 0 0 ${sweep} ${at(r, from)}z`;
    const d = full
      ? ring(radius, 1) + (hole ? ring(hole, 0) : '')
      : hole
        ? `M${at(radius, from)}A${px(radius)} ${px(radius)} 0 ${big} 1 ${at(radius, to)}L${at(hole, to)}A${px(hole)} ${px(hole)} 0 ${big} 0 ${at(hole, from)}z`
        : `M${px(cx)} ${px(cy)}L${at(radius, from)}A${px(radius)} ${px(radius)} 0 ${big} 1 ${at(radius, to)}z`;
    const thin = turn * radius < 5;
    nodes.push(
      el('path', {
        d,
        fill: p.color,
        stroke: full || thin ? undefined : theme.surface,
        'stroke-width': full || thin ? undefined : 2,
        'stroke-linejoin': 'round',
      }),
    );
    hits.push(
      el(
        'path',
        { d, fill: 'transparent' },
        el('title', {}, `${p.name}\n${showValue(p.value, s.style)} (${percentText(i)})`),
      ),
    );
    const mid = from + turn / 2;
    if (outside) {
      const side = Math.cos(mid) >= 0 ? 1 : -1;
      outer.push({
        side,
        x: cx + radius * Math.cos(mid),
        ex: cx + (radius + 14) * Math.cos(mid),
        y: cy + (radius + 14) * Math.sin(mid),
        text: `${p.name} ${percentText(i)}`,
      });
    } else if (options.sliceLabels !== 'none') {
      const text = options.sliceLabels === 'percent' ? percentText(i) : showValue(p.value, s.style);
      const r = full && !hole ? 0 : hole ? (radius + hole) / 2 : radius * 0.7;
      const w = textWidth(text, 14, true);
      if (
        w <= (hole ? radius - hole : radius * 0.6) &&
        (full || w * 0.8 + 6 <= 2 * r * Math.sin(Math.min(turn, Math.PI) / 2))
      )
        nodes.push(
          drawText(text, cx + r * Math.cos(mid), cy + r * Math.sin(mid) + 5, inkOn(p.color), {
            'text-anchor': 'middle',
            'font-size': 14,
            'font-weight': 'bold',
          }),
        );
    }
  });

  for (const side of [1, -1] as const) {
    const list = outer.filter((o) => o.side === side).sort((a, b) => a.y - b.y);
    const gap = 20;
    // Down first, so that no two labels touch, then back up from the bottom edge.
    list.forEach((o, i) => (o.y = Math.max(o.y, i ? (list[i - 1]?.y ?? 0) + gap : top + 8)));
    for (let i = list.length - 1; i >= 0; i--) {
      const o = list[i];
      if (o)
        o.y = Math.min(o.y, i === list.length - 1 ? height - EDGE : (list[i + 1]?.y ?? 0) - gap);
    }
    for (const o of list) {
      const x = cx + side * (radius + 26);
      const startY =
        cy +
        ((o.x - cx) ** 2 <= radius ** 2
          ? Math.sign(o.y - cy) * Math.sqrt(Math.max(0, radius ** 2 - (o.x - cx) ** 2))
          : 0);
      nodes.push(
        el('path', {
          d: `M${px(o.x)} ${px(startY)}L${px(x - side * 4)} ${px(o.y)}H${px(x)}`,
          fill: 'none',
          stroke: theme.axis,
        }),
        drawText(
          fitText(o.text, width / 2 - radius - 26 - 12, LABEL_SIZE),
          x + side * 5,
          o.y + 4.5,
          theme.ink,
          {
            'text-anchor': side > 0 ? 'start' : 'end',
          },
        ),
      );
    }
  }
  if (!outside) {
    const x = width - EDGE - legendWidth + 24;
    const row = 28;
    const start = cy - (slices.length * row) / 2;
    slices.forEach((p, i) => {
      const y = start + i * row + row / 2;
      const value = `${showValue(p.value, s.style)} (${percentText(i)})`;
      const room = width - EDGE - x;
      nodes.push(
        el('rect', { x: px(x), y: px(y - 6), width: 12, height: 12, rx: 3, fill: p.color }),
        drawText(
          fitText(p.name, room - 20 - textWidth(value, LABEL_SIZE) - 12, LABEL_SIZE),
          x + 20,
          y + 4.5,
          theme.ink,
        ),
        drawText(value, width - EDGE, y + 4.5, theme.quiet, { 'text-anchor': 'end' }),
      );
    });
  }
  if (options.donut)
    nodes.push(
      drawText(
        fitText(showValue(Number(total.toPrecision(14)), s.style), hole * 1.7, 26, true),
        cx,
        cy + 5,
        theme.ink,
        {
          'text-anchor': 'middle',
          'font-size': 26,
          'font-weight': 'bold',
        },
      ),
      drawText('Total', cx, cy + 25, theme.quiet, { 'text-anchor': 'middle' }),
    );
  const name = data.labelName ? `${s.name} by ${data.labelName}` : s.name;
  return {
    chart: figure(size, options.title.trim() || name, theme.background, nodes),
    hits,
    slices,
  };
}
