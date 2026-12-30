/** One chart engine behind Chart Maker, Pie Chart Maker, Bar Graph Maker and Line Graph Maker (ADR-095). */
import type { Diagnostic, Engine } from '../../workspace/contracts';
import { utf8ByteLength } from '../../workspace/utf8';
import { svgText, type SvgNode } from '../svg-draw';
import {
  readChartData,
  type ChartType,
  type ColumnInfo,
  type Combine,
  type Report,
  type Series,
} from './data';
import { drawChart, summary, type DrawOptions } from './draw';
import { showValue } from './numbers';
import { drawPie, type Slice, type SliceLabels } from './pie';
import { locate, readTable } from './table';
import { SIZES, themeFor, type Background, type Shape, type Size } from './theme';

export const CHART_HARD_BYTES = 20_000_000;
const MAX_ROWS = 100_000;
/** The table under the chart is for reading; a longer one is better read in a spreadsheet. */
const TABLE_ROWS = 200;

export interface ChartOptions {
  type?: ChartType;
  title?: string;
  xLabel?: string;
  yLabel?: string;
  labels?: string;
  hidden?: readonly string[];
  /** Colors the visitor picked, by the name of a column or slice. */
  colors?: Readonly<Record<string, string>>;
  combine?: Combine;
  header?: 'auto' | 'yes' | 'no';
  sheet?: string;
  shape?: Shape;
  /** The room on the page, when it is wider than the shape. Only for looking at: downloads keep the shape. */
  screen?: Size;
  background?: Background;
  showValues?: boolean;
  arrange?: DrawOptions['arrange'];
  sort?: DrawOptions['sort'];
  log?: boolean;
  zero?: boolean;
  joinGaps?: boolean;
  markers?: boolean;
  donut?: boolean;
  sliceLabels?: SliceLabels;
  binaryBytes?: Uint8Array;
}

export interface ChartResult {
  type: ChartType;
  svg: string;
  /** The same picture, and invisible areas that carry the values for the page. */
  tree: SvgNode;
  hits: SvgNode[];
  /** The same data drawn for the room on the page. */
  screen?: Pick<ChartResult, 'tree' | 'hits'>;
  name: string;
  columns: ColumnInfo[];
  labelColumn: string;
  /** What has a color: columns, or the slices of a pie. */
  colored: { name: string; color: string }[];
  table: { head: string[]; rows: string[][]; total: number };
}

export function chartEngine(
  defaults: ChartOptions & { type: ChartType },
): Engine<ChartOptions | undefined> {
  return (input, given, ctx) => {
    const options = { ...defaults, ...given };
    const diagnostics: Diagnostic[] = [];
    const report: Report = (severity, code, message, offset = 0) =>
      diagnostics.push({
        severity,
        code,
        message,
        ...(options.binaryBytes ? { offset: 0, line: 1, column: 1 } : locate(input, offset)),
      });
    const inputBytes = options.binaryBytes?.length ?? utf8ByteLength(input);
    if (inputBytes > CHART_HARD_BYTES) {
      report('error', 'CHART_TOO_LARGE', 'The data is larger than 20 MB.', 0);
      return { ok: false, diagnostics };
    }
    ctx.progress(0, 3);
    const read = readTable(input, options, report);
    if (!read.ok) return { ok: false, diagnostics };
    const { table } = read;
    if (table.rows.length > MAX_ROWS) {
      report(
        'warning',
        'CHART_ROW_LIMIT',
        `The chart uses the first ${MAX_ROWS.toLocaleString('en-US')} of ${table.rows.length.toLocaleString('en-US')} rows.`,
      );
      table.rows = table.rows.slice(0, MAX_ROWS);
    }
    ctx.progress(1, 3);
    const found = readChartData(table, options, report);
    if (!found) return { ok: false, diagnostics };
    const { data } = found;
    const theme = themeFor(options.background ?? 'white');
    const picked = (name: string) => {
      const color =
        options.colors && Object.hasOwn(options.colors, name) ? options.colors[name] : '';
      return color && /^#[0-9a-f]{6}$/i.test(color) ? color : undefined;
    };
    const colorOf = (s: Series) => picked(s.name) ?? theme.colors[s.color] ?? theme.other;
    const title = options.title ?? '';
    const draw = (
      size: Size,
      say: Report,
    ): { chart: SvgNode; hits: SvgNode[]; slices?: Slice[] } | null => {
      if (options.type === 'pie')
        return drawPie(
          data,
          {
            title,
            size,
            donut: options.donut ?? false,
            sliceLabels: options.sliceLabels ?? 'percent',
            sort: options.sort ?? 'desc',
          },
          theme,
          picked,
          say,
        );
      return drawChart(
        data,
        {
          type: options.type,
          title,
          xLabel: options.xLabel ?? '',
          yLabel: options.yLabel ?? '',
          size,
          showValues: options.showValues ?? false,
          arrange: options.arrange ?? 'grouped',
          sort: options.sort ?? 'none',
          log: options.log ?? false,
          zero: options.zero ?? false,
          joinGaps: options.joinGaps ?? false,
          markers: options.markers ?? true,
        },
        theme,
        colorOf,
        say,
      );
    };
    ctx.progress(2, 3);
    const drawn = draw(SIZES[options.shape ?? 'wide'], report);
    if (!drawn || diagnostics.some((d) => d.severity === 'error'))
      return { ok: false, diagnostics };
    const { chart, hits } = drawn;
    const colored: ChartResult['colored'] =
      drawn.slices?.map(({ name, color }) => ({ name, color })) ??
      data.series.map((s) => ({ name: s.name, color: colorOf(s) }));
    // The notes belong to the picture that is downloaded, so this drawing says nothing.
    const shown = options.screen && draw(options.screen, () => undefined);
    const rows = data.labels.slice(0, TABLE_ROWS).map((label, i) => [
      label || '(empty)',
      ...data.series.map((s) => {
        const v = s.values[i];
        return v === null || v === undefined ? '' : showValue(v, s.style);
      }),
    ]);
    const result: ChartResult = {
      type: options.type,
      svg: svgText(chart),
      tree: chart,
      hits,
      ...(shown && { screen: { tree: shown.chart, hits: shown.hits } }),
      name: title.trim() || summary(data),
      columns: found.info,
      labelColumn: found.labelColumn,
      colored,
      table: {
        head: [data.labelName || 'Row', ...data.series.map((s) => s.name)],
        rows,
        total: data.labels.length,
      },
    };
    const output = [result.table.head, ...rows]
      .map((row) => row.map((cell) => cell.replace(/[\t\r\n]+/g, ' ')).join('\t'))
      .join('\n');
    ctx.progress(3, 3);
    return {
      ok: true,
      output,
      diagnostics,
      stats: { inputBytes, outputBytes: utf8ByteLength(result.svg) },
      data: result,
    };
  };
}
