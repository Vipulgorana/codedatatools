import { describe, expect, it } from 'vitest';
import type { SvgNode } from '../svg-draw';
import { engine, MAX_BOXES, type GraphOptions, type GraphResult } from './index';

const run = (value: unknown, options?: GraphOptions) => {
  const input = typeof value === 'string' ? value : JSON.stringify(value);
  const r = engine(input, options, { progress: () => undefined });
  if (r instanceof Promise) throw new Error('unexpected promise');
  return { ...r, codes: r.diagnostics.map((d) => d.code), graph: r.data as GraphResult };
};
const order = {
  id: 7,
  customer: { name: 'Ada', tags: ['new', 'eu'] },
  items: [{ sku: 'A' }, { sku: 'B' }],
  note: null,
  empty: {},
};
const paths = (g: GraphResult) =>
  g.hits.flatMap((h) =>
    h.attrs['data-path'] === undefined ? [] : [`${h.attrs['data-path']} ${h.attrs['data-open']}`],
  );
const boxesOf = (g: GraphResult): SvgNode['attrs'][] => {
  const group = g.tree.children.find((c) => typeof c !== 'string' && c.tag === 'g');
  if (!group || typeof group === 'string') return [];
  return group.children.flatMap((c) =>
    typeof c !== 'string' && c.tag === 'rect' ? [c.attrs] : [],
  );
};

describe('json-graph', () => {
  it('draws a box for each object and list that is not empty', () => {
    const { graph, output } = run(order);
    expect(graph.boxes).toBe(6);
    expect(output).toBe('6 of 7 objects and lists drawn');
    expect(paths(graph)).toEqual([
      '$.customer true',
      '$.items true',
      '$.customer.tags true',
      '$.items[0] true',
      '$.items[1] true',
    ]);
    for (const part of ['"Ada"', '{2}', '[2]']) expect(graph.svg).toContain(part);
  });
  it('opens as many levels as asked, and single boxes on top of that', () => {
    expect(paths(run(order, { levels: '1' }).graph)).toEqual(['$.customer false', '$.items false']);
    const one = run(order, { levels: '1', toggled: ['$.customer'] }).graph;
    expect(paths(one)).toEqual(['$.customer true', '$.items false', '$.customer.tags false']);
    expect(run(order, { toggled: ['$.items'] }).graph.boxes).toBe(3);
  });
  it('keeps boxes apart and inside the picture', () => {
    const deep = (n: number): unknown =>
      n === 0 ? [1, 2, 3] : { a: deep(n - 1), b: [deep(n - 1)], c: 'x'.repeat(n * 7) };
    const { graph } = run(deep(4));
    const boxes = boxesOf(graph).map(
      (a) => [Number(a.x), Number(a.y), Number(a.width), Number(a.height)] as const,
    );
    expect(boxes).toHaveLength(graph.boxes);
    boxes.forEach(([x, y, w, h], i) => {
      expect(
        x >= 0 &&
          y >= 0 &&
          x + w <= Number(graph.tree.attrs.width) &&
          y + h <= Number(graph.tree.attrs.height),
      ).toBe(true);
      for (const [x2, y2, w2, h2] of boxes.slice(i + 1))
        expect(x < x2 + w2 && x2 < x + w && y < y2 + h2 && y2 < y + h).toBe(false);
    });
  });
  it('limits boxes and rows, and says so', () => {
    const many = run(
      Array.from({ length: 1000 }, (_, i) => ({ i })),
      { rows: '500' },
    );
    expect(many.codes).toEqual(['GRAPH_BOXES_CLOSED', 'GRAPH_ROWS_HIDDEN']);
    expect(many.graph.boxes).toBe(MAX_BOXES);
    const rows = run(
      Array.from({ length: 60 }, (_, i) => i),
      { rows: '10' },
    );
    expect(rows.codes).toEqual(['GRAPH_ROWS_HIDDEN']);
    expect(rows.graph.svg).toContain('… 50 more');
  });
  it('writes text as text, keeps long numbers and quotes odd keys in the path', () => {
    const { graph } = run('{"a b":{"x":1},"<img>":12345678901234567890,"t":"<script>"}');
    expect(graph.svg).not.toMatch(/<img|<script/);
    expect(graph.svg).toContain('12345678901234567890');
    expect(paths(graph)).toEqual(['$["a b"] true']);
  });
  it('takes single values, JSON Lines and errors', () => {
    expect(run('42').graph.boxes).toBe(1);
    expect(run('{"a":1}\n{"a":2}').codes).toContain('JSON_LINES');
    expect(run('{"a":1,"a":2}').codes).toContain('JSON_DUPLICATE_KEY');
    expect(run('{"a":1,}').codes).toEqual(['JSON_TRAILING_COMMA']);
    expect(run(`"${'x'.repeat(5 * 1024 * 1024)}"`).codes).toEqual(['INPUT_TOO_LARGE']);
  });
});

describe('other formats and search', () => {
  const ctx = { progress: () => undefined };
  const svg = (input: string, options = {}) =>
    (engine(input, options, ctx).data as { svg: string }).svg;

  it.each([
    ['YAML', 'name: quokka\nage: 3'],
    ['XML', '<pet><name>quokka</name></pet>'],
    ['CSV', 'name,age\nquokka,3\nwombat,4'],
  ])('draws %s and says what it read', (format, input) => {
    const result = engine(input, {}, ctx);
    expect(result.ok).toBe(true);
    expect(result.diagnostics.map((d) => d.message)).toContain(`This was read as ${format}.`);
    expect(svg(input)).toContain('quokka');
  });

  it('marks what was found, also inside closed levels', () => {
    const input = '{"a":{"b":{"c":"quokka"}},"d":1}';
    const options = { levels: '1', find: 'QUOK' };
    expect(svg(input, options).match(/data-found/g)).toHaveLength(1);
    expect(engine(input, options, ctx).diagnostics.map((d) => d.message)).toContain(
      '1 row is marked.',
    );
  });
});
