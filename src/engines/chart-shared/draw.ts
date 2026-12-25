/** Bars, lines, areas and points on two axes. */
import { el, figure, fitText, px, textWidth, wrapText, type SvgNode } from '../svg-draw';
import type { ChartData, ChartType, Report, Series } from './data';
import { showTick, showValue } from './numbers';
import { linearAxis, logAxis, timeAxis, type Axis } from './scale';
import {
  drawLegend,
  drawText,
  drawTitle,
  EDGE,
  inkOn,
  LABEL_SIZE,
  SIZES,
  type Shape,
  type Theme,
} from './theme';

export interface DrawOptions {
  type: Exclude<ChartType, 'pie'>;
  title: string;
  xLabel: string;
  yLabel: string;
  shape: Shape;
  showValues: boolean;
  arrange: 'grouped' | 'stacked' | 'percent';
  sort: 'none' | 'desc' | 'asc' | 'name';
  log: boolean;
  zero: boolean;
  joinGaps: boolean;
  markers: boolean;
}

export const MAX_BARS = 200;
const MAX_POINTS = 5_000;
const LINE_HEIGHT = 16;

const MARKS = ['circle', 'square', 'triangle', 'diamond', 'cross', 'down', 'circle', 'square'];

function mark(index: number, x: number, y: number, color: string, ring: string, r = 4.5): SvgNode {
  const shape = MARKS[index] ?? 'circle';
  const paint = { fill: color, stroke: ring, 'stroke-width': 1.5 };
  if (shape === 'circle') return el('circle', { cx: px(x), cy: px(y), r, ...paint });
  if (shape === 'square')
    return el('rect', { x: px(x - r), y: px(y - r), width: 2 * r, height: 2 * r, ...paint });
  const k = r * 1.3;
  const points =
    shape === 'triangle'
      ? [0, -k, k, k * 0.8, -k, k * 0.8]
      : shape === 'down'
        ? [0, k, k, -k * 0.8, -k, -k * 0.8]
        : shape === 'diamond'
          ? [0, -k, k, 0, 0, k, -k, 0]
          : [-2, -k, 2, -k, 2, -2, k, -2, k, 2, 2, 2, 2, k, -2, k, -2, 2, -k, 2, -k, -2, -2, -2];
  const d = points.map((p, i) => px(p + (i % 2 ? y : x))).join(' ');
  return el('polygon', { points: d, ...paint });
}

function sortRows(data: ChartData, sort: DrawOptions['sort']): ChartData {
  if (sort === 'none') return data;
  const total = data.labels.map((_, i) =>
    data.series.reduce((sum, s) => sum + (s.values[i] ?? 0), 0),
  );
  const names = new Intl.Collator('en', { numeric: true });
  const order = data.labels
    .map((_, i) => i)
    .sort((a, b) =>
      sort === 'name'
        ? names.compare(data.labels[a] ?? '', data.labels[b] ?? '')
        : ((total[a] ?? 0) - (total[b] ?? 0)) * (sort === 'desc' ? -1 : 1),
    );
  return {
    ...data,
    labels: order.map((i) => data.labels[i] ?? ''),
    series: data.series.map((s) => ({ ...s, values: order.map((i) => s.values[i] ?? null) })),
  };
}

const extent = (
  values: Iterable<number | null | undefined>,
  keep: (v: number) => boolean = () => true,
) => {
  let low = Infinity;
  let high = -Infinity;
  for (const v of values)
    if (v !== null && v !== undefined && Number.isFinite(v) && keep(v)) {
      if (v < low) low = v;
      if (v > high) high = v;
    }
  return low <= high ? { low, high } : null;
};

/** Keeps the lowest and highest point of every pixel column, so peaks stay visible. */
export function thin(points: readonly { x: number; y: number; i: number }[], limit: number) {
  if (points.length <= limit) return [...points];
  const size = Math.ceil(points.length / (limit / 2));
  const out: { x: number; y: number; i: number }[] = [];
  for (let from = 0; from < points.length; from += size) {
    let low = points[from];
    let high = low;
    for (let i = from; i < Math.min(points.length, from + size); i++) {
      const p = points[i];
      if (!p || !low || !high) continue;
      if (p.y < low.y) low = p;
      if (p.y > high.y) high = p;
    }
    if (!low || !high) continue;
    if (low === high) out.push(low);
    else out.push(...(low.i < high.i ? [low, high] : [high, low]));
  }
  const last = points.at(-1);
  if (last && out.at(-1) !== last) out.push(last);
  return out;
}

export function drawChart(
  input: ChartData,
  options: DrawOptions,
  theme: Theme,
  colorOf: (s: Series) => string,
  report: Report,
): { chart: SvgNode; hits: SvgNode[] } {
  const { type } = options;
  const bars = type === 'bar' || type === 'hbar';
  const flat = type === 'hbar';
  let data = bars ? sortRows(input, options.sort) : input;
  if (bars && data.labels.length > MAX_BARS) {
    report(
      'warning',
      'CHART_TOO_MANY_ROWS',
      `The chart shows the first ${MAX_BARS} of ${data.labels.length.toLocaleString('en-US')} rows. A line chart can show all of them.`,
    );
    data = {
      ...data,
      labels: data.labels.slice(0, MAX_BARS),
      series: data.series.map((s) => ({ ...s, values: s.values.slice(0, MAX_BARS) })),
    };
  }
  const { labels, series, x: along } = data;
  const n = labels.length;
  const stackable = bars || type === 'area';
  const stacked = stackable && options.arrange !== 'grouped' && series.length > 1;
  const percent = stacked && options.arrange === 'percent';
  if (percent && series.some((s) => s.values.some((v) => v !== null && v < 0))) {
    report(
      'error',
      'CHART_NEGATIVE_SHARES',
      'Shares of 100% need values of zero or more. Choose another arrangement.',
      0,
    );
    return { chart: el('svg'), hits: [] };
  }
  const log = options.log && !stacked;
  if (options.log && stacked)
    report(
      'info',
      'CHART_NO_LOG',
      'Stacked values need a normal scale, so the logarithmic one is off.',
    );

  /** What is drawn: from and to of each value on the value axis. */
  const spans = series.map(() => new Array<[number, number] | null>(n).fill(null));
  let dropped = 0;
  for (let i = 0; i < n; i++) {
    let up = 0;
    let down = 0;
    const total = percent ? series.reduce((sum, s) => sum + (s.values[i] ?? 0), 0) : 1;
    series.forEach((s, k) => {
      const row = spans[k];
      let v = s.values[i] ?? null;
      if (!row || v === null) return;
      if (log && v <= 0) {
        dropped++;
        return;
      }
      if (!stacked) {
        row[i] = [0, v];
        return;
      }
      if (percent) v = total === 0 ? 0 : (v / total) * 100;
      if (v >= 0) {
        row[i] = [up, up + v];
        up += v;
      } else {
        row[i] = [down, down + v];
        down += v;
      }
    });
  }
  if (dropped > 0)
    report(
      'warning',
      'CHART_LOG_SKIPPED',
      `A logarithmic scale has no place for zero or less: ${dropped} ${dropped === 1 ? 'value was' : 'values were'} left out.`,
    );

  const range = extent(
    spans.flatMap((row) => row.flatMap((s) => (s ? s : []))),
    (v) => !log || v > 0,
  );
  if (!range) {
    report('error', 'CHART_NO_NUMBERS', 'There are no values left to draw.', 0);
    return { chart: el('svg'), hits: [] };
  }
  const drawn =
    extent(
      spans.flatMap((row) => row.map((s) => s?.[1])),
      (v) => !log || v > 0,
    ) ?? range;

  const size = { ...SIZES[options.shape] };
  if (flat) {
    const perRow = stacked ? 24 : Math.max(24, series.length * 12 + 10);
    size.height = Math.max(size.height, n * perRow + 150);
  }
  const { width, height } = size;
  const nodes: SvgNode[] = [];
  const title = drawTitle(options.title, width, theme);
  nodes.push(...title.nodes);
  let top = title.bottom;
  if (series.length > 1) {
    const legend = drawLegend(
      series.map((s, k) => ({
        name: s.name,
        color: colorOf(s),
        ...(type === 'scatter' && {
          mark: (x: number, y: number) => mark(k, x, y, colorOf(s), theme.surface),
        }),
      })),
      width,
      top,
      theme,
    );
    nodes.push(...legend.nodes);
    top = legend.bottom;
  }
  top += 8;

  const style = percent
    ? { decimal: '.' as const, prefix: '', suffix: '%' }
    : { ...(series[0]?.style ?? { decimal: '.' as const, prefix: '', suffix: '' }) };
  if (
    !percent &&
    series.some((s) => s.style.prefix !== style.prefix || s.style.suffix !== style.suffix)
  ) {
    style.prefix = '';
    style.suffix = '';
  }
  const count = Math.max(3, Math.round((flat ? width - 200 : height - 180) / (flat ? 110 : 60)));
  const whole = series.every((s) => s.values.every((v) => v === null || Number.isInteger(v)));
  const values: Axis = log
    ? logAxis(drawn.low, drawn.high)
    : percent
      ? linearAxis(0, 100, count)
      : bars || type === 'area' || options.zero
        ? linearAxis(Math.min(0, range.low), Math.max(0, range.high), count, false, whole)
        : linearAxis(drawn.low, drawn.high, count, false, whole);
  const largest = Math.max(Math.abs(values.min), Math.abs(values.max));
  const valueTicks = values.ticks.map((t) => ({
    at: values.at(t),
    text: showTick(t, log ? Math.min(t, 1) : values.step, largest, style),
  }));

  // Axis titles, then the room that the tick labels need.
  const yTitle = flat ? options.xLabel : options.yLabel;
  const xTitle = flat ? options.yLabel : options.xLabel;
  const rowNames = labels.map((l) => (l === '' ? '(empty)' : l));
  const wide = (texts: readonly string[]) =>
    texts.reduce((max, t) => Math.max(max, textWidth(t, LABEL_SIZE)), 0);
  const left =
    EDGE +
    (yTitle ? 22 : 0) +
    Math.min(flat ? width * 0.35 : 140, wide(flat ? rowNames : valueTicks.map((t) => t.text))) +
    10;
  const right = width - EDGE - (flat ? 16 : 6);
  const plotWidth = right - left;
  const band = flat ? 0 : plotWidth / Math.max(1, n);

  // The labels along the bottom.
  type Label = { x: number; lines: string[]; turned?: boolean };
  const bottomLabels: Label[] = [];
  let bottomRoom = LINE_HEIGHT;
  let positions: (i: number) => number = (i) => left + band * (i + 0.5);
  const hasAxis = !bars && along !== null;
  if (flat) {
    valueTicks.forEach((t) => bottomLabels.push({ x: left + t.at * plotWidth, lines: [t.text] }));
  } else if (hasAxis) {
    let xAxis: Axis;
    const reach = extent(along.values) ?? { low: 0, high: 1 };
    const wanted = Math.max(2, Math.floor(plotWidth / 100));
    let show: (t: number) => string;
    if (along.kind === 'time') {
      const axis = timeAxis(reach.low, reach.high, wanted);
      xAxis = axis;
      show = axis.label;
    } else {
      const tight = type !== 'scatter';
      const axis = linearAxis(reach.low, reach.high, wanted, tight);
      if (along.kind === 'year') axis.ticks = axis.ticks.filter(Number.isInteger);
      xAxis = axis;
      show = (t) =>
        along.kind === 'year'
          ? String(t)
          : showTick(t, axis.step, Math.max(Math.abs(axis.min), Math.abs(axis.max)), along.style);
    }
    const axis = xAxis;
    positions = (i) => left + axis.at(along.values[i] ?? 0) * plotWidth;
    let end = -Infinity;
    for (const t of axis.ticks) {
      const text = show(t);
      const half = textWidth(text, LABEL_SIZE) / 2;
      const x = left + axis.at(t) * plotWidth;
      if (x - half < end + 10 || x + half > width - 4) continue;
      end = x + half;
      bottomLabels.push({ x, lines: [text] });
    }
  } else {
    const room = band - 8;
    const longest = wide(rowNames);
    const longestWord = wide(rowNames.flatMap((l) => l.split(' ')));
    if (longest <= room)
      rowNames.forEach((l, i) => bottomLabels.push({ x: positions(i), lines: [l] }));
    else if (longestWord <= room && longest <= room * 2.4) {
      rowNames.forEach((l, i) =>
        bottomLabels.push({ x: positions(i), lines: wrapText(l, room, LABEL_SIZE, 3) }),
      );
      bottomRoom = LINE_HEIGHT * bottomLabels.reduce((m, l) => Math.max(m, l.lines.length), 1);
    } else {
      const every = Math.max(1, Math.ceil(17 / band));
      const cut = Math.min(150, height * 0.25);
      let longestShown = 0;
      rowNames.forEach((l, i) => {
        if (i % every !== 0) return;
        // A turned label near the left edge has less room.
        const text = fitText(l, Math.min(cut, (positions(i) - 8) / 0.77), LABEL_SIZE);
        longestShown = Math.max(longestShown, textWidth(text, LABEL_SIZE));
        bottomLabels.push({ x: positions(i), lines: [text], turned: true });
      });
      bottomRoom = longestShown * 0.65 + 14;
    }
  }
  const bottom = height - EDGE - (xTitle ? 26 : 0) - bottomRoom - 8;
  const plotHeight = bottom - top;
  const vAt = (v: number) =>
    flat ? left + values.at(v) * plotWidth : bottom - values.at(v) * plotHeight;

  // Grid and labels.
  for (const t of valueTicks) {
    const p = flat ? left + t.at * plotWidth : bottom - t.at * plotHeight;
    nodes.push(
      el(
        'line',
        flat
          ? { x1: px(p), x2: px(p), y1: top, y2: px(bottom), stroke: theme.grid }
          : { x1: px(left), x2: px(right), y1: px(p), y2: px(p), stroke: theme.grid },
      ),
    );
    if (!flat)
      nodes.push(drawText(t.text, left - 10, p + 4.5, theme.quiet, { 'text-anchor': 'end' }));
  }
  for (const l of bottomLabels)
    l.lines.forEach((line, i) => {
      const y = bottom + 20 + i * LINE_HEIGHT;
      nodes.push(
        drawText(line, l.x + (l.turned ? 4 : 0), l.turned ? bottom + 15 : y, theme.quiet, {
          'text-anchor': l.turned ? 'end' : 'middle',
          transform: l.turned ? `rotate(-40 ${px(l.x + 4)} ${px(bottom + 15)})` : undefined,
        }),
      );
    });
  const rowHeight = plotHeight / Math.max(1, n);
  if (flat)
    rowNames.forEach((l, i) =>
      nodes.push(
        drawText(
          fitText(l, width * 0.35, LABEL_SIZE),
          left - 10,
          top + rowHeight * (i + 0.5) + 4.5,
          theme.quiet,
          {
            'text-anchor': 'end',
          },
        ),
      ),
    );
  if (xTitle)
    nodes.push(
      drawText(
        fitText(xTitle, plotWidth, LABEL_SIZE),
        left + plotWidth / 2,
        height - EDGE + 2,
        theme.ink,
        {
          'text-anchor': 'middle',
        },
      ),
    );
  if (yTitle) {
    const y = top + plotHeight / 2;
    nodes.push(
      drawText(fitText(yTitle, plotHeight, LABEL_SIZE), EDGE + 6, y, theme.ink, {
        'text-anchor': 'middle',
        transform: `rotate(-90 ${EDGE + 6} ${px(y)})`,
      }),
    );
  }

  const say = (s: Series, i: number) => {
    const v = s.values[i];
    if (v === null || v === undefined) return 'no value';
    const span = spans[series.indexOf(s)]?.[i];
    const share =
      percent && span ? ` (${showValue(Number((span[1] - span[0]).toFixed(1)), style)})` : '';
    return showValue(v, s.style) + share;
  };
  const tip = (i: number, only?: Series) => {
    const name = rowNames[i] ?? '';
    const lines = (only ? [only] : series).map((s) =>
      series.length === 1 && !only ? say(s, i) : `${s.name}: ${say(s, i)}`,
    );
    return el('title', {}, [name, ...lines].join('\n'));
  };
  const hits: SvgNode[] = [];
  const base = log ? values.min : Math.min(Math.max(0, values.min), values.max);
  let unlabeled = 0;

  if (bars) {
    const slot = flat ? rowHeight : band;
    const together = slot * (stacked || series.length === 1 ? 0.7 : 0.8);
    const each = stacked || series.length === 1 ? Math.min(together, 72) : together / series.length;
    const thick = Math.max(0.5, each > 6 && !stacked && series.length > 1 ? each - 2 : each);
    series.forEach((s, k) => {
      const color = colorOf(s);
      const last = (i: number, sign: number) =>
        !series.some(
          (_, j) =>
            j > k && Math.sign((spans[j]?.[i]?.[1] ?? 0) - (spans[j]?.[i]?.[0] ?? 0)) === sign,
        );
      spans[k]?.forEach((span, i) => {
        if (!span) return;
        const centre = (flat ? top : left) + slot * (i + 0.5);
        const across =
          stacked || series.length === 1 ? centre - each / 2 : centre - together / 2 + each * k;
        const from = vAt(stacked ? span[0] : base);
        let to = vAt(span[1]);
        const sign = Math.sign(span[1] - (stacked ? span[0] : base));
        if (sign === 0) return;
        const outer = !stacked || last(i, sign);
        const gap = stacked && !outer && Math.abs(to - from) > 4 ? 2 : 0;
        to -= Math.sign(to - from) * gap;
        const length = Math.abs(to - from);
        const r = outer ? Math.min(4, thick / 2, length) : 0;
        const way = Math.sign(to - from);
        // Square where the bar starts, round where the value is.
        const d = flat
          ? `M${px(from)} ${px(across)}H${px(to - way * r)}q${px(way * r)} 0 ${px(way * r)} ${px(r)}V${px(across + thick - r)}q0 ${px(r)} ${px(-way * r)} ${px(r)}H${px(from)}z`
          : `M${px(across)} ${px(from)}V${px(to - way * r)}q0 ${px(way * r)} ${px(r)} ${px(way * r)}H${px(across + thick - r)}q${px(r)} 0 ${px(r)} ${px(-way * r)}V${px(from)}z`;
        nodes.push(el('path', { d, fill: color }));
        if (!options.showValues) return;
        const value = s.values[i] ?? 0;
        const text = percent
          ? showValue(Number((span[1] - span[0]).toFixed(1)), style)
          : showValue(value, s.style);
        const w = textWidth(text, 12);
        const middle = across + thick / 2;
        if (stacked) {
          const fits = flat ? w + 6 <= length && thick >= 14 : w <= thick - 2 && length >= 16;
          if (!fits) {
            unlabeled++;
            return;
          }
          const mid = (from + to) / 2;
          nodes.push(
            drawText(text, flat ? mid : middle, (flat ? middle : mid) + 4, inkOn(color), {
              'text-anchor': 'middle',
              'font-size': 12,
            }),
          );
          return;
        }
        if (flat ? thick < 9 : w > Math.max(slot / series.length, thick) + 1) {
          unlabeled++;
          return;
        }
        // Outside the bar, or inside when it ends at the edge of the chart.
        const inside = flat && (way > 0 ? to + w + 8 > width - 4 : to - w - 8 < left);
        nodes.push(
          flat
            ? drawText(
                text,
                to + way * (inside ? -6 : 6),
                middle + 4,
                inside ? inkOn(color) : theme.ink,
                {
                  'text-anchor': way > 0 !== inside ? 'start' : 'end',
                  'font-size': 12,
                },
              )
            : drawText(text, middle, to + (way < 0 ? -5 : 15), theme.ink, {
                'text-anchor': 'middle',
                'font-size': 12,
              }),
        );
      });
    });
    for (let i = 0; i < n; i++)
      hits.push(
        el(
          'rect',
          flat
            ? {
                x: px(left),
                y: px(top + slot * i),
                width: px(plotWidth),
                height: px(slot),
                fill: 'transparent',
              }
            : {
                x: px(left + slot * i),
                y: px(top),
                width: px(slot),
                height: px(plotHeight),
                fill: 'transparent',
              },
          tip(i),
        ),
      );
  } else if (type === 'scatter') {
    const every = Math.max(1, Math.ceil((n * series.length) / MAX_POINTS));
    if (every > 1)
      report(
        'info',
        'CHART_THINNED',
        `Drawn with every ${every === 2 ? 'second' : every === 3 ? 'third' : `${every}th`} point, because ${(n * series.length).toLocaleString('en-US')} points would hide each other.`,
      );
    series.forEach((s, k) => {
      spans[k]?.forEach((span, i) => {
        if (!span || i % every !== 0 || !Number.isFinite(along?.values[i])) return;
        const x = positions(i);
        const y = vAt(span[1]);
        nodes.push(mark(k, x, y, colorOf(s), theme.surface));
        hits.push(
          el(
            'circle',
            { cx: px(x), cy: px(y), r: 9, fill: 'transparent' },
            el(
              'title',
              {},
              `${series.length > 1 ? `${s.name}\n` : ''}${data.labelName || 'Row'}: ${rowNames[i] ?? ''}\n${s.name}: ${say(s, i)}`,
            ),
          ),
        );
      });
    });
  } else {
    const shownRows = new Set<number>();
    let thinned = false;
    for (const [k, s] of series.entries()) {
      const row = spans[k];
      if (!row) continue;
      const color = colorOf(s);
      const runs: { x: number; y: number; i: number }[][] = [[]];
      row.forEach((span, i) => {
        if (!span) {
          if (!options.joinGaps && (runs.at(-1)?.length ?? 0) > 0) runs.push([]);
          return;
        }
        runs.at(-1)?.push({ x: positions(i), y: vAt(span[1]), i });
      });
      const dots = options.markers && n <= 40;
      for (const run of runs) {
        const limit = Math.max(200, Math.round((2400 * run.length) / Math.max(1, n)));
        const points = thin(run, limit);
        thinned ||= points.length < run.length;
        for (const p of points) shownRows.add(p.i);
        const first = points[0];
        const last = points.at(-1);
        if (!first || !last) continue;
        const path = points.map((p) => `${px(p.x)} ${px(p.y)}`);
        if (type === 'area') {
          const under = stacked
            ? points.map((p) => `${px(p.x)} ${px(vAt(row[p.i]?.[0] ?? 0))}`).reverse()
            : [`${px(last.x)} ${px(vAt(base))}`, `${px(first.x)} ${px(vAt(base))}`];
          nodes.push(
            el('path', {
              d: `M${path.join('L')}L${under.join('L')}z`,
              fill: color,
              'fill-opacity': stacked ? 0.75 : 0.18,
            }),
          );
        }
        nodes.push(
          el('path', {
            d: `M${path.join('L')}`,
            fill: 'none',
            stroke: color,
            'stroke-width': 2,
            'stroke-linejoin': 'round',
            'stroke-linecap': 'round',
          }),
        );
        for (const p of points)
          if (dots || run.length === 1)
            nodes.push(
              el('circle', {
                cx: px(p.x),
                cy: px(p.y),
                r: 4,
                fill: color,
                stroke: theme.surface,
                'stroke-width': 2,
              }),
            );
        if (options.showValues)
          for (const p of points) {
            const text = say(s, p.i);
            const step = n > 1 ? plotWidth / (n - 1) : plotWidth;
            if (textWidth(text, 12) > step) {
              unlabeled++;
              continue;
            }
            nodes.push(
              drawText(
                text,
                Math.min(p.x, right - textWidth(text, 12) / 2 + 10),
                p.y - 9,
                theme.ink,
                {
                  'text-anchor': 'middle',
                  'font-size': 12,
                  stroke: theme.surface,
                  'stroke-width': 3,
                  'stroke-linejoin': 'round',
                  'paint-order': 'stroke',
                },
              ),
            );
          }
      }
    }
    if (thinned)
      report(
        'info',
        'CHART_THINNED',
        `There are more points than the picture has room for. The line keeps the highest and lowest value of every small stretch.`,
      );
    const rows = [...(thinned ? shownRows : labels.keys())].sort((a, b) => a - b);
    const step = Math.max(1, Math.ceil(rows.length / 600));
    const stops = rows.filter((_, i) => i % step === 0);
    stops.forEach((i, at) => {
      const x = positions(i);
      const before = stops[at - 1];
      const after = stops[at + 1];
      const from = before === undefined ? left : (positions(before) + x) / 2;
      const to = after === undefined ? right : (positions(after) + x) / 2;
      hits.push(
        el(
          'rect',
          {
            x: px(from),
            y: px(top),
            width: px(Math.max(0, to - from)),
            height: px(plotHeight),
            fill: 'transparent',
            'data-x': px(x),
          },
          tip(i),
        ),
      );
    });
  }
  if (unlabeled > 0)
    report(
      'info',
      'CHART_VALUES_HIDDEN',
      `${unlabeled} ${unlabeled === 1 ? 'value has' : 'values have'} no room and ${unlabeled === 1 ? 'is' : 'are'} only in the table below.`,
    );

  // The line that bars and areas stand on.
  const zero = bars || type === 'area' ? vAt(base) : bottom;
  nodes.push(
    el(
      'line',
      flat
        ? { x1: px(zero), x2: px(zero), y1: px(top), y2: px(bottom), stroke: theme.axis }
        : { x1: px(left), x2: px(right), y1: px(zero), y2: px(zero), stroke: theme.axis },
    ),
  );
  return {
    chart: figure(size, options.title.trim() || summary(data), theme.background, nodes),
    hits,
  };
}

export const summary = (data: ChartData): string => {
  const names = data.series.map((s) => s.name).join(', ');
  return data.labelName ? `${names} by ${data.labelName}` : names;
};
