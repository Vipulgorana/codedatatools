/** Turns a table into labels and series, the way a person would read it. */
import type { Diagnostic } from '../../workspace/contracts';
import { isBlank, numberStyle, readDate, readNumber, type NumberStyle } from './numbers';
import type { Table } from './table';

export type ChartType = 'bar' | 'hbar' | 'line' | 'area' | 'scatter' | 'pie';
export type Combine = 'sum' | 'average' | 'count' | 'none';

export interface Series {
  name: string;
  values: (number | null)[];
  style: NumberStyle;
  color: number;
}

export interface ChartData {
  labelName: string;
  labels: string[];
  /** Positions for charts with a real x axis. */
  x: { kind: 'time' | 'number' | 'year'; values: number[]; style: NumberStyle } | null;
  series: Series[];
}

export interface DataOptions {
  type: ChartType;
  /** Name of the column with the labels, or the x values of a scatter plot. */
  labels?: string;
  /** Columns that the visitor switched off. */
  hidden?: readonly string[];
  combine?: Combine;
}

export interface ColumnInfo {
  name: string;
  numeric: boolean;
}

export const MAX_SERIES = 8;
export const NO_LABELS = '(row number)';

const LABEL_NAME =
  /^(?:years?|dates?|day|months?|quarter|weeks?|time|timestamp|hours?|id|no\.?|nr\.?|#|x|age|jahr|datum|año|fecha|année)$/i;
const isYear = (cell: string) => /^(?:1[5-9]|20|21)\d{2}$/.test(cell.trim());

export type Report = (
  severity: Diagnostic['severity'],
  code: string,
  message: string,
  offset?: number,
) => void;

export function describeColumns(table: Table): {
  info: ColumnInfo[];
  styles: NumberStyle[];
  numbers: (number | null)[][];
} {
  const styles: NumberStyle[] = [];
  const numbers: (number | null)[][] = [];
  const info = table.columns.map((name, c) => {
    const cells = table.rows.map((row) => row[c] ?? '');
    const style = numberStyle(cells, table.separator);
    const values = cells.map((cell) => readNumber(cell, style));
    styles.push(style);
    numbers.push(values);
    const filled = cells.filter((cell) => !isBlank(cell)).length;
    const read = values.filter((v) => v !== null).length;
    return { name, numeric: read > 0 && read * 2 > filled };
  });
  return { info, styles, numbers };
}

function chooseLabels(
  table: Table,
  info: readonly ColumnInfo[],
  numbers: readonly (number | null)[][],
  options: DataOptions,
): number {
  if (options.labels === NO_LABELS) return -1;
  const wanted = options.labels ? table.columns.indexOf(options.labels) : -1;
  if (wanted >= 0) return wanted;
  if (options.type === 'scatter') return info.findIndex((c) => c.numeric);
  const text = info.findIndex(
    (c, i) => !c.numeric && table.rows.some((row) => !isBlank(row[i] ?? '')),
  );
  if (text >= 0) return text;
  if (info.length < 2) return -1;
  const first = numbers[0] ?? [];
  if (LABEL_NAME.test(info[0]?.name ?? '') || table.rows.every((row) => isYear(row[0] ?? '')))
    return 0;
  // A first column that only goes up is a position, not a measurement.
  const rising = first.every((v, i) => v !== null && (i === 0 || v > (first[i - 1] ?? v)));
  return rising && first.length > 2 && (options.type === 'line' || options.type === 'area')
    ? 0
    : -1;
}

/** Adds up rows with the same label. Returns null when every label is used once. */
function combineRows(data: ChartData, how: Combine): ChartData | null {
  const at = new Map<string, number[]>();
  data.labels.forEach((label, i) => {
    const list = at.get(label);
    if (list) list.push(i);
    else at.set(label, [i]);
  });
  if (at.size === data.labels.length) return null;
  return {
    ...data,
    labels: [...at.keys()],
    series: data.series.map((s) => ({
      ...s,
      values: [...at.values()].map((rows) => {
        const found = rows.map((r) => s.values[r]).filter((v) => v !== null && v !== undefined);
        if (how === 'count') return rows.length;
        if (found.length === 0) return null;
        const sum = found.reduce((a, b) => a + b, 0);
        return Number((how === 'average' ? sum / found.length : sum).toPrecision(14));
      }),
    })),
  };
}

const plain: NumberStyle = { decimal: '.', prefix: '', suffix: '' };

export function readChartData(
  table: Table,
  options: DataOptions,
  report: Report,
): { data: ChartData; info: ColumnInfo[]; labelColumn: string } | null {
  const { info, styles, numbers } = describeColumns(table);
  const { type } = options;
  const labelAt = chooseLabels(table, info, numbers, options);
  const labelName = labelAt < 0 ? '' : (table.columns[labelAt] ?? '');
  const labels = table.rows.map((row, i) =>
    labelAt < 0 ? String(i + 1) : (row[labelAt] ?? '').replace(/\s+/g, ' ').trim(),
  );
  const labelColumn = labelAt < 0 ? NO_LABELS : labelName;
  const candidates = table.columns
    .map((_, c) => c)
    .filter((c) => c !== labelAt && info[c]?.numeric);
  const grouped = type === 'bar' || type === 'hbar' || type === 'pie';

  if (candidates.length === 0) {
    if (grouped && labelAt >= 0) {
      const ones = labels.map(() => 1);
      const counted = combineRows(
        {
          labelName,
          labels,
          x: null,
          series: [{ name: 'Rows', values: ones, style: plain, color: 0 }],
        },
        'count',
      );
      if (counted) {
        report(
          'info',
          'CHART_COUNTED_ROWS',
          `No column with numbers was found, so the chart counts how often each value of "${labelName}" occurs.`,
        );
        return { data: counted, info, labelColumn };
      }
    }
    report(
      'error',
      'CHART_NO_NUMBERS',
      type === 'scatter'
        ? 'A scatter plot needs two columns with numbers.'
        : 'No column with numbers was found. The chart needs at least one.',
      0,
    );
    return null;
  }

  const shown = candidates.filter((c) => !options.hidden?.includes(table.columns[c] ?? ''));
  if (shown.length === 0) {
    report(
      'error',
      'CHART_NOTHING_SELECTED',
      'Every column is switched off. Tick at least one.',
      0,
    );
    return null;
  }
  const used = shown.slice(0, type === 'pie' ? 1 : MAX_SERIES);
  if (type !== 'pie' && shown.length > MAX_SERIES)
    report(
      'warning',
      'CHART_TOO_MANY_COLUMNS',
      `The chart shows the first ${MAX_SERIES} of ${shown.length} columns. Untick columns to see the others.`,
    );

  let skipped = 0;
  let example = '';
  for (const c of used)
    table.rows.forEach((row, r) => {
      const cell = row[c] ?? '';
      if (numbers[c]?.[r] !== null || isBlank(cell)) return;
      skipped++;
      example ||= cell.slice(0, 40);
    });
  if (skipped > 0)
    report(
      'warning',
      'CHART_NOT_A_NUMBER',
      `${skipped} ${skipped === 1 ? 'cell is not a number and was' : 'cells are not numbers and were'} left out, for example "${example}".`,
    );

  let x: ChartData['x'] = null;
  if (!grouped && labelAt >= 0) {
    const dates = table.rows.map((row) => readDate(row[labelAt] ?? ''));
    if (type !== 'scatter' && dates.every((d) => d !== null))
      x = { kind: 'time', values: dates, style: plain };
    else if (info[labelAt]?.numeric) {
      const values = numbers[labelAt] ?? [];
      const years = table.rows.every((row) => isYear(row[labelAt] ?? ''));
      if (type === 'scatter' || values.every((v) => v !== null))
        x = {
          kind: years ? 'year' : 'number',
          values: values.map((v) => v ?? Number.NaN),
          style: styles[labelAt] ?? plain,
        };
    } else if (type === 'scatter') {
      report(
        'error',
        'CHART_NO_NUMBERS',
        `The column "${labelName}" for the horizontal axis has no numbers.`,
        0,
      );
      return null;
    }
  }
  if (type === 'scatter' && !x)
    x = { kind: 'number', values: labels.map((_, i) => i + 1), style: plain };

  let data: ChartData = {
    labelName,
    labels,
    x,
    // The colour belongs to the column, so it stays when another column is switched off.
    series: used.map((c) => ({
      name: table.columns[c] ?? '',
      values: numbers[c] ?? [],
      style: styles[c] ?? plain,
      color: candidates.length <= MAX_SERIES ? candidates.indexOf(c) : used.indexOf(c),
    })),
  };

  if (x && type !== 'scatter' && x.values.some((v, i) => i > 0 && v < (x.values[i - 1] ?? v))) {
    const order = x.values.map((_, i) => i).sort((a, b) => (x.values[a] ?? 0) - (x.values[b] ?? 0));
    data = {
      ...data,
      labels: order.map((i) => labels[i] ?? ''),
      x: { ...x, values: order.map((i) => x.values[i] ?? 0) },
      series: data.series.map((s) => ({ ...s, values: order.map((i) => s.values[i] ?? null) })),
    };
    report('info', 'CHART_SORTED', `The rows were put in the order of "${labelName}".`);
  }

  const combine = options.combine ?? 'sum';
  if (grouped && combine !== 'none') {
    const combined = combineRows(data, combine);
    if (combined) {
      data = combined;
      const what = { sum: 'added together', average: 'averaged', count: 'counted' }[combine];
      report('info', 'CHART_ROWS_COMBINED', `Rows with the same "${labelName}" were ${what}.`);
    }
    if (combine === 'count')
      data = {
        ...data,
        series: data.series.slice(0, 1).map((s) => ({
          ...s,
          name: 'Rows',
          style: plain,
          values: combined ? s.values : s.values.map(() => 1),
        })),
      };
  }
  if (data.series.every((s) => s.values.every((v) => v === null))) {
    report('error', 'CHART_NO_NUMBERS', 'The chosen columns have no numbers.', 0);
    return null;
  }
  return { data, info, labelColumn };
}
