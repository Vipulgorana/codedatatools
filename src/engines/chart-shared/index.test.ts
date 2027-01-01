import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { zipDeflated } from '../xlsx-shared';
import { CHART_MAKER_CODES } from '../chart-maker';
import { svgText, type SvgNode } from '../svg-draw';
import { chartEngine, type ChartOptions, type ChartResult } from './index';
import type { Combine } from './data';
import { numberStyle, readDate, readNumber, showTick, showValue } from './numbers';
import { shares } from './pie';
import { linearAxis, logAxis, timeAxis } from './scale';
import { thin } from './draw';

const engine = chartEngine({ type: 'bar' });
const strToU8 = (s: string) => new TextEncoder().encode(s);
const zipped = (files: Record<string, Uint8Array>) =>
  zipDeflated(Object.entries(files).map(([name, bytes]) => ({ name, bytes })));
const ctx = { progress: () => undefined };
const run = (input: string, options?: ChartOptions) => {
  const result = engine(input, options, ctx);
  if (result instanceof Promise) throw new Error('unexpected promise');
  return {
    ...result,
    codes: result.diagnostics.map((d) => d.code),
    chart: result.data as ChartResult,
  };
};
const marks = (node: SvgNode, tag: string): SvgNode[] =>
  node.children.flatMap((c) =>
    typeof c === 'string' ? [] : [...(c.tag === tag ? [c] : []), ...marks(c, tag)],
  );
const texts = (r: ChartResult) => marks(r.tree, 'text').map((t) => t.children.join(''));

describe('numbers', () => {
  const read = (cells: string[], separator = ',') => {
    const style = numberStyle(cells, separator);
    return cells.map((c) => readNumber(c, style));
  };
  it('reads what people write in tables', () => {
    expect(read(['1,234.50', '$1,250', '(300)', '-5', '45%', '1 250', '1.5e3', '.5'])).toEqual([
      1234.5, 1250, -300, -5, 45, 1250, 1500, 0.5,
    ]);
    expect(read(['12,5', '1.250', '−'])).toEqual([12.5, 1250, null]);
    expect(read(['1.234,50', '7'])).toEqual([1234.5, 7]);
    expect(read(['1,234'])).toEqual([1234]);
    expect(read(['1,234'], ';')).toEqual([1.234]);
    expect(read(['1,00,000'])).toEqual([100000]); // Indian grouping
  });
  it('refuses what is not a number', () => {
    expect(read(['12 kg', '1-2', '2025-01-01', '1.2.3', 'n/a', '', '$', '$5€', '--5'])).toEqual(
      Array(9).fill(null),
    );
  });
  it('reads ISO dates only', () => {
    expect(readDate('2025-03-01')).toBe(Date.UTC(2025, 2, 1));
    expect(readDate('2025-03-01 14:30')).toBe(Date.UTC(2025, 2, 1, 14, 30));
    expect(readDate('2025-03-01T14:30:00+02:00')).toBe(Date.UTC(2025, 2, 1, 12, 30));
    for (const no of ['2025-02-30', '03/04/2025', '2025', '2025-13-01'])
      expect(readDate(no)).toBeNull();
  });
  it('writes values and axis labels', () => {
    const plain = { decimal: '.', prefix: '', suffix: '' } as const;
    expect(showValue(-1234.5, { ...plain, prefix: '$' })).toBe('−$1,234.5');
    expect(showTick(1_500_000, 500_000, 2e6, plain)).toBe('1.5M');
    expect(showTick(0.25, 0.25, 1, plain)).toBe('0.25');
    expect(showTick(7.5, 2.5, 10, { ...plain, suffix: '%' })).toBe('7.5%');
  });
});

describe('axes', () => {
  it('uses round steps', () => {
    expect(linearAxis(0, 97, 5).ticks).toEqual([0, 20, 40, 60, 80, 100]);
    expect(linearAxis(0, 2, 6, false, true).ticks).toEqual([0, 1, 2]);
    expect(linearAxis(0, 0.3, 3).ticks).toEqual([0, 0.1, 0.2, 0.3]);
    expect(linearAxis(5, 5, 4).min).toBeLessThan(5);
    expect(logAxis(3, 900).ticks).toEqual([1, 10, 100, 1000]);
  });
  it('puts dates on days, months and years', () => {
    const day = timeAxis(Date.UTC(2025, 0, 1), Date.UTC(2025, 0, 8), 7);
    expect(day.ticks.map(day.label)[1]).toBe('2 Jan');
    const year = timeAxis(Date.UTC(1990, 0, 1), Date.UTC(2025, 0, 1), 7);
    expect(year.ticks.map(year.label)).toContain('2000');
    const month = timeAxis(Date.UTC(2024, 0, 1), Date.UTC(2024, 11, 1), 6);
    expect(month.ticks.map(month.label)).toContain('Mar 2024');
  });
});

describe('reading data', () => {
  it('finds labels and numbers in every format', () => {
    for (const input of [
      'city,a,b\nOslo,1,2\nRome,3,4',
      'city\ta\tb\nOslo\t1\t2\nRome\t3\t4',
      '[{"city":"Oslo","a":1,"b":2},{"city":"Rome","a":3,"b":4}]',
      '[["city","a","b"],["Oslo",1,2],["Rome",3,4]]',
      '{"ok":true,"data":[{"city":"Oslo","a":1,"b":2},{"city":"Rome","a":3,"b":4}]}',
      '{"city":["Oslo","Rome"],"a":[1,3],"b":[2,4]}',
    ])
      expect(run(input).chart.table).toEqual({
        head: ['city', 'a', 'b'],
        rows: [
          ['Oslo', '1', '2'],
          ['Rome', '3', '4'],
        ],
        total: 2,
      });
    expect(run('{"Oslo":1,"Rome":3}').chart.table.rows).toEqual([
      ['Oslo', '1'],
      ['Rome', '3'],
    ]);
    expect(run('[{"n":"x","u":{"a":1,"b":2}}]').chart.table.head).toEqual(['n', 'u.a', 'u.b']);
  });
  it('tells a header from data', () => {
    expect(run('Oslo,1\nRome,3').chart.table).toMatchObject({
      head: ['Column 1', 'Column 2'],
      total: 2,
    });
    expect(run('a,b\n1,2\n3,4', { header: 'no' }).codes).toContain('CHART_NOT_A_NUMBER');
    expect(run(',2024,2025\nOslo,1,2').chart.table.head).toEqual(['Column 1', '2024', '2025']);
  });
  it('uses a year as the label and other numbers as values', () => {
    expect(run('year,n\n2024,5\n2025,6').chart.labelColumn).toBe('year');
    expect(run('a,b\n7,5\n3,6').chart.table.head).toEqual(['Row', 'a', 'b']);
  });
  it('reads a workbook', () => {
    const cell = (r: string, v: string) =>
      /^\d/.test(v)
        ? `<c r="${r}"><v>${v}</v></c>`
        : `<c r="${r}" t="inlineStr"><is><t>${v}</t></is></c>`;
    const sheet = (rows: string[][]) =>
      strToU8(
        `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows
          .map(
            (row, i) =>
              `<row r="${i + 1}">${row.map((v, c) => cell('AB'.charAt(c) + (i + 1), v)).join('')}</row>`,
          )
          .join('')}</sheetData></worksheet>`,
      );
    const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    const bytes = zipped({
      '_rels/.rels': strToU8(
        `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
      ),
      'xl/workbook.xml': strToU8(
        `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><sheets><sheet name="First" sheetId="1" r:id="r1"/><sheet name="Second" sheetId="2" r:id="r2"/></sheets></workbook>`,
      ),
      'xl/_rels/workbook.xml.rels': strToU8(
        `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="r2" Type="${R}/worksheet" Target="worksheets/sheet2.xml"/></Relationships>`,
      ),
      'xl/worksheets/sheet1.xml': sheet([
        ['city', 'n'],
        ['Oslo', '5'],
      ]),
      'xl/worksheets/sheet2.xml': sheet([
        ['city', 'n'],
        ['Rome', '9'],
      ]),
    });
    const first = run('', { binaryBytes: bytes });
    expect(first.codes).toEqual(['CHART_OTHER_SHEETS']);
    expect(first.chart.table.rows).toEqual([['Oslo', '5']]);
    expect(run('', { binaryBytes: bytes, sheet: 'second' }).chart.table.rows).toEqual([
      ['Rome', '9'],
    ]);
    expect(run('', { binaryBytes: bytes, sheet: '2' }).ok).toBe(true);
    expect(run('', { binaryBytes: bytes, sheet: 'x' }).codes).toEqual(['CHART_SHEET_NOT_FOUND']);
    expect(run('', { binaryBytes: bytes.slice(0, 80) }).codes).toEqual(['CHART_FILE_UNREADABLE']);
    expect(run('', { binaryBytes: strToU8('a,b\nx,1') }).ok).toBe(true);
    expect(run('', { binaryBytes: Uint8Array.of(0x61, 0xff) }).codes).toEqual([
      'CHART_FILE_UNREADABLE',
    ]);
  });
  it('explains what it cannot use', () => {
    const cases: [string, string, ChartOptions?][] = [
      ['', 'CHART_EMPTY'],
      ['{"a": }', 'CHART_JSON_INVALID'],
      ['[]', 'CHART_JSON_NO_ROWS'],
      ['{}', 'CHART_JSON_NO_ROWS'],
      ['a,b\n"x,1', 'CHART_CSV_INVALID'],
      ['a,b\nx,\ud800', 'CHART_TEXT_BROKEN'],
      ['a,b\nx,y\nz,w', 'CHART_NO_NUMBERS', { type: 'line' }],
      ['a,b\nx,1', 'CHART_NOTHING_SELECTED', { hidden: ['b'] }],
      ['a,b,c\nx,1,-2', 'CHART_NEGATIVE_SHARES', { arrange: 'percent' }],
      ['a,b\nx,-1', 'CHART_NO_NUMBERS', { type: 'pie' }],
      ['a,b\nx,-1', 'CHART_NO_NUMBERS', { type: 'line', log: true }],
    ];
    for (const [input, code, options] of cases) {
      const r = run(input, options);
      expect(r.ok, input).toBe(false);
      expect(r.codes, input).toContain(code);
    }
    expect(run('{"a": }').diagnostics[0]).toMatchObject({ line: 1, column: 7 });
  });
  it('adds up, averages, counts or keeps rows with the same label', () => {
    const input = 'k,n\na,1\nb,5\na,3';
    const cells = (combine: Combine) =>
      run(input, { combine }).chart.table.rows.map((r) => r.join('='));
    expect(cells('sum')).toEqual(['a=4', 'b=5']);
    expect(cells('average')).toEqual(['a=2', 'b=5']);
    expect(cells('count')).toEqual(['a=2', 'b=1']);
    expect(cells('none')).toEqual(['a=1', 'b=5', 'a=3']);
    expect(run('red\nblue\nred', { header: 'no' }).chart.table.rows).toEqual([
      ['red', '2'],
      ['blue', '1'],
    ]);
  });
});

describe('drawing', () => {
  const sales = 'm,a,b\nJan,10,20\nFeb,30,10\nMar,0,40';
  it('draws one bar for each value, on a zero line', () => {
    const { chart } = run(sales);
    expect(marks(chart.tree, 'path')).toHaveLength(5); // the zero has no bar
    expect(texts(chart)).toEqual(
      expect.arrayContaining(['Jan', 'Feb', 'Mar', '0', '40', 'a', 'b']),
    );
    expect(chart.hits).toHaveLength(3);
    expect(marks(chart.hits[0] as SvgNode, 'title')[0]?.children[0]).toBe('Jan\na: 10\nb: 20');
  });
  it('keeps the color of a column when another one is switched off', () => {
    const both = run(sales).chart.colored;
    expect(run(sales, { hidden: ['a'] }).chart.colored).toEqual([both[1]]);
    expect(run(sales, { colors: { a: '#123456', b: 'url(x)' } }).chart.colored).toEqual([
      { name: 'a', color: '#123456' },
      both[1],
    ]);
  });
  it('writes text of the visitor as text', () => {
    const { chart } = run('k,n\n<script>alert(1)</script>,5\n"a&b""c\u0001",3', {
      title: '"><img src=x onerror=1>',
      type: 'hbar',
    });
    expect(chart.svg).not.toMatch(/<script|<img/);
    expect(chart.svg).toContain('&lt;script&gt;');
    expect(svgText({ tag: 'a', attrs: { b: '"<&' }, children: ['\u0001&'] })).toBe(
      '<a b="&quot;&lt;&amp;"> &amp;</a>',
    );
  });
  it('has no NaN and no endless number in any type', () => {
    const inputs = [
      sales,
      'x,y\n1,1',
      'x,y\n5,\n6,7',
      'd,n\n2025-01-01,0',
      'a,b\nx,1e300\ny,1e-300',
    ];
    for (const type of ['bar', 'hbar', 'line', 'area', 'scatter', 'pie'] as const)
      for (const input of inputs)
        for (const more of [
          {},
          { arrange: 'stacked' },
          { log: true },
          { showValues: true, shape: 'square' },
        ] as const) {
          const r = run(input, { type, ...more });
          if (r.ok) expect(r.chart.svg, `${type} ${input}`).not.toMatch(/NaN|Infinity|undefined/);
        }
  });
  it('leaves a gap for a missing value and joins it on request', () => {
    const input = 'd,n\n2025-01-01,1\n2025-01-02,2\n2025-01-03,\n2025-01-05,4\n2025-01-06,5';
    const lines = (joinGaps: boolean) =>
      marks(run(input, { type: 'line', joinGaps }).chart.tree, 'path').length;
    expect(lines(false)).toBe(2);
    expect(lines(true)).toBe(1);
  });
  it('sorts dates and gives them their true distance', () => {
    const r = run('d,n\n2025-01-11,3\n2025-01-01,1\n2025-01-02,2', { type: 'line' });
    expect(r.codes).toEqual(['CHART_SORTED']);
    const x = marks(r.chart.tree, 'circle').map((c) => Number(c.attrs.cx));
    expect(((x[2] ?? 0) - (x[1] ?? 0)) / ((x[1] ?? 0) - (x[0] ?? 1))).toBeCloseTo(9, 0);
  });
  it('keeps the peak of a long series', () => {
    const points = Array.from({ length: 50_000 }, (_, i) => ({ x: i, y: i === 31_234 ? 9 : 0, i }));
    const kept = thin(points, 2000);
    expect(kept.length).toBeLessThanOrEqual(2001);
    expect(kept.some((p) => p.i === 31_234)).toBe(true);
    const rows = points.map((p) => `${p.x},${p.y}`).join('\n');
    const r = run(`x,n\n${rows}`, { type: 'line' });
    expect(r.codes).toEqual(['CHART_THINNED']);
    expect(r.chart.svg.length).toBeLessThan(100_000);
  });
  it('limits bars, columns and rows, and says so', () => {
    const many = Array.from({ length: 300 }, (_, i) => `r${i},${i}`).join('\n');
    expect(run(`k,n\n${many}`).codes).toContain('CHART_TOO_MANY_ROWS');
    const wide = Array.from({ length: 12 }, (_, i) => `c${i}`);
    const r = run(`k,${wide.join(',')}\nx,${wide.map((_, i) => i + 1).join(',')}`);
    expect(r.codes).toContain('CHART_TOO_MANY_COLUMNS');
    expect(r.chart.colored).toHaveLength(8);
  });
});

describe('pie', () => {
  it('has shares that add up to 100', () => {
    for (const values of [
      [1, 1, 1],
      [1, 2, 3, 4, 5, 6, 7],
      [999_999, 1],
      [0.1, 0.2],
    ]) {
      const tenths = shares(values).map((v) => Math.round(v * 10));
      expect(tenths.reduce((a, b) => a + b, 0)).toBe(1000);
    }
  });
  it('joins small slices and draws one slice as a circle', () => {
    const rows = Array.from({ length: 12 }, (_, i) => `r${i},${i + 1}`).join('\n');
    const r = run(`k,n\n${rows}`, { type: 'pie' });
    expect(r.codes).toEqual(['CHART_SMALL_SLICES']);
    expect(r.chart.colored.at(-1)?.name).toBe('Other (5)');
    expect(texts(r.chart)).toContain('Other (5)');
    const one = run('k,n\nx,5', { type: 'pie', donut: true });
    expect(texts(one.chart)).toEqual(expect.arrayContaining(['100%', 'Total']));
  });
  it('leaves out negative values', () => {
    expect(run('k,n\nx,5\ny,-2', { type: 'pie' }).codes).toEqual(['CHART_NEGATIVE_SLICES']);
  });
});

it('draws the chart a second time for the room on the page', () => {
  const screen = { width: 1000, height: 420 };
  for (const type of ['bar', 'pie'] as const) {
    const plain = run('k,n\na,1\nb,2', { type }).chart;
    const { chart } = run('k,n\na,1\nb,2', { type, screen });
    expect(plain.screen).toBeUndefined();
    // Downloads do not depend on the size of somebody's screen.
    expect(chart.svg).toBe(plain.svg);
    expect(chart.screen?.tree.attrs.viewBox).toBe('0 0 1000 420');
    expect(chart.screen?.hits).toHaveLength(chart.hits.length);
  }
});

it('lists every message code for the pages', () => {
  const dir = 'src/engines/chart-shared';
  const source = readdirSync(dir)
    .filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'))
    .map((f) => readFileSync(`${dir}/${f}`, 'utf8'))
    .join('\n');
  const used = new Set(source.match(/(?<=')CHART_[A-Z_]+(?=')/g));
  expect([...used].sort()).toEqual([...CHART_MAKER_CODES].sort());
});
