/** Draws JSON as boxes and lines (ADR-097): one box for each object and list, one row for each value. */
import type { Diagnostic, Engine } from '../../workspace/contracts';
import { detectText } from '../../lib/detect';
import { utf8ByteLength } from '../../workspace/utf8';
import type { Background } from '../chart-shared/theme';
import { engine as fromCsv } from '../csv-to-json';
import { engine as fromXml } from '../xml-to-json';
import { engine as fromYaml } from '../yaml-to-json';
import type { JsonAstNode } from '../json-shared/ast';
import { JSON_LINES_CODE, parseDocuments } from '../json-shared/lines';
import { textLocation } from '../json-shared/location';
import { JSON_SYNTAX_ERROR_CODES, JSON_WARNING_CODES } from '../json-shared/scan';
import { el, figure, px, svgText, type SvgNode } from '../svg-draw';

export const GRAPH_HARD_BYTES = 5 * 1024 * 1024;
export const MAX_BOXES = 400;

/** Every message this tool can give; its page explains them. */
export const JSON_GRAPH_CODES = [
  ...JSON_SYNTAX_ERROR_CODES,
  ...JSON_WARNING_CODES,
  JSON_LINES_CODE,
  'INPUT_TOO_COMPLEX',
  'INPUT_TOO_LARGE',
  'GRAPH_BOXES_CLOSED',
  'GRAPH_ROWS_HIDDEN',
  'GRAPH_READ_AS',
  'GRAPH_FOUND',
] as const;

export interface GraphOptions {
  /** How many levels are open at the start, or `all`. */
  levels?: string;
  /** Rows in one box. */
  rows?: string;
  background?: Background;
  /** `auto` tells JSON, YAML, XML and CSV apart. */
  format?: string;
  /** Rows whose name or value holds this text are marked, and every level is opened. */
  find?: string;
  /** Paths of boxes that the visitor opened or closed. */
  toggled?: readonly string[];
}

export interface GraphResult {
  svg: string;
  tree: SvgNode;
  hits: SvgNode[];
  name: string;
  boxes: number;
  /** Objects and lists in the whole document. */
  total: number;
}

type Container = Extract<JsonAstNode, { kind: 'array' | 'object' }>;
type Kind = JsonAstNode['kind'];

interface Row {
  key: string;
  text: string;
  kind: Kind;
  path: string;
  full: string;
  /** Rows with a box of their own. */
  child?: { node: Container; open: Box | null };
}
interface Box {
  title: string;
  depth: number;
  rows: Row[];
  more: number;
  width: number;
  height: number;
  x: number;
  y: number;
  /** Height with everything that hangs on it. */
  span: number;
}

const SIZE = 13;
const CHAR = SIZE * 0.602;
const ROW = 22;
const HEAD = 28;
const PAD = 12;
const COLUMN_GAP = 76;
const BOX_GAP = 18;
const EDGE = 24;
const MONO = 'Menlo, Consolas, "Liberation Mono", "Courier New", monospace';
const KEY_CHARS = 28;
const VALUE_CHARS = 40;

const COLORS = {
  light: {
    page: '#ffffff',
    box: '#ffffff',
    head: '#eaf1fd',
    line: '#c3c9d4',
    edge: '#9aa4b5',
    ink: '#191919',
    key: '#1b4f9c',
    quiet: '#5c5c5c',
    string: '#0f7038',
    number: '#a34700',
    boolean: '#6239d1',
    null: '#666666',
  },
  dark: {
    page: '#191919',
    box: '#222427',
    head: '#24344d',
    line: '#474c55',
    edge: '#7c8494',
    ink: '#efefef',
    key: '#9cc4f7',
    quiet: '#b0b0b0',
    string: '#86d9a6',
    number: '#f2a878',
    boolean: '#bcacff',
    null: '#a3a3a3',
  },
} as const;

const clip = (text: string, chars: number) => {
  const units = [...text.replace(/\s+/g, ' ')];
  return units.length > chars ? `${units.slice(0, chars - 1).join('')}…` : units.join('');
};
/** East Asian characters and emoji take two places in a monospaced font. */
const places = (text: string) => {
  let n = 0;
  for (const c of text)
    n += (c.codePointAt(0) ?? 0) >= 0x1100 && !/[\u2000-\u2bff]/.test(c) ? 2 : 1;
  return n;
};

const sizeOf = (node: Container) =>
  node.kind === 'array' ? node.items.length : node.members.length;
const countText = (node: Container) =>
  node.kind === 'array' ? `[${sizeOf(node)}]` : `{${sizeOf(node)}}`;
const step = (key: string) =>
  /^[A-Za-z_$][\w$]*$/.test(key) ? `.${key}` : `[${JSON.stringify(key)}]`;

function* entries(node: Container): Generator<{ key: string; path: string; value: JsonAstNode }> {
  if (node.kind === 'array')
    for (const [i, value] of node.items.entries()) yield { key: String(i), path: `[${i}]`, value };
  else for (const { key, value } of node.members) yield { key, path: step(key), value };
}

function countContainers(root: JsonAstNode): number {
  let n = 0;
  const stack = [root];
  for (let node = stack.pop(); node; node = stack.pop()) {
    if (node.kind === 'array') for (const item of node.items) stack.push(item);
    else if (node.kind === 'object') for (const m of node.members) stack.push(m.value);
    else continue;
    n++;
  }
  return n;
}

/** Makes the boxes level by level, so that a limit cuts off the deepest ones. */
function makeBoxes(root: Container, levels: number, maxRows: number, toggled: ReadonlySet<string>) {
  const boxes: Box[] = [];
  let closedByLimit = 0;
  let hiddenRows = 0;
  const queue: { node: Container; title: string; path: string; depth: number; row?: Row }[] = [
    { node: root, title: 'JSON', path: '$', depth: 0 },
  ];
  for (let at = 0; at < queue.length; at++) {
    const next = queue[at];
    if (!next) break;
    if (boxes.length >= MAX_BOXES) {
      closedByLimit++;
      continue;
    }
    const rows: Row[] = [];
    for (const { key, path, value } of entries(next.node)) {
      if (rows.length === maxRows) break;
      const full = next.path + path;
      if (value.kind === 'array' || value.kind === 'object') {
        const row: Row = { key, text: countText(value), kind: value.kind, path: full, full: '' };
        rows.push(row);
        if (sizeOf(value) === 0) continue;
        row.child = { node: value, open: null };
        const open = next.depth + 1 < levels !== toggled.has(full);
        if (open) queue.push({ node: value, title: key, path: full, depth: next.depth + 1, row });
      } else {
        const text = value.kind === 'string' ? value.value : value.raw;
        rows.push({
          key,
          text: clip(value.kind === 'string' ? `"${text}"` : text, VALUE_CHARS),
          kind: value.kind,
          path: full,
          full: text.slice(0, 300),
        });
      }
    }
    const more = sizeOf(next.node) - rows.length;
    hiddenRows += more;
    const title = clip(`${next.title} ${countText(next.node)}`, KEY_CHARS + VALUE_CHARS);
    const longest = rows.reduce(
      (max, r) =>
        Math.max(max, places(clip(r.key, KEY_CHARS)) + 2 + places(r.text) + (r.child ? 3 : 0)),
      places(title),
    );
    const box: Box = {
      title,
      depth: next.depth,
      rows,
      more,
      width: Math.max(120, Math.ceil(longest * CHAR) + 2 * PAD),
      height: HEAD + (rows.length + (more > 0 ? 1 : 0)) * ROW + 6,
      x: 0,
      y: 0,
      span: 0,
    };
    boxes.push(box);
    if (next.row?.child) next.row.child.open = box;
  }
  return { boxes, closedByLimit, hiddenRows };
}

/** Columns by depth; a box stands beside the middle of what hangs on it. */
function layOut(boxes: readonly Box[]): { width: number; height: number } {
  const columns: number[] = [];
  for (const b of boxes) columns[b.depth] = Math.max(columns[b.depth] ?? 0, b.width);
  const starts: number[] = [];
  columns.reduce((x, w, i) => {
    starts[i] = x;
    return x + w + COLUMN_GAP;
  }, EDGE);
  const children = (b: Box) => b.rows.flatMap((r) => r.child?.open ?? []);
  // Boxes are in order of depth, so children come after their parents.
  for (const b of [...boxes].reverse()) {
    const inner = children(b).reduce((sum, c, i) => sum + c.span + (i ? BOX_GAP : 0), 0);
    b.span = Math.max(b.height, inner);
  }
  const root = boxes[0];
  if (!root) return { width: 0, height: 0 };
  root.y = EDGE + (root.span - root.height) / 2;
  const tops = new Map<Box, number>([[root, EDGE]]);
  for (const b of boxes) {
    b.x = starts[b.depth] ?? EDGE;
    const kids = children(b);
    const inner = kids.reduce((sum, c, i) => sum + c.span + (i ? BOX_GAP : 0), 0);
    let top = (tops.get(b) ?? EDGE) + (b.span - inner) / 2;
    for (const c of kids) {
      tops.set(c, top);
      c.y = top + (c.span - c.height) / 2;
      top += c.span + BOX_GAP;
    }
  }
  const last = columns.length - 1;
  return {
    width: Math.ceil((starts[last] ?? 0) + (columns[last] ?? 0) + EDGE),
    height: Math.ceil(root.span + 2 * EDGE),
  };
}

const NAMES: Record<string, string> = { yaml: 'YAML', xml: 'XML', csv: 'CSV' };

function formatOf(input: string, chosen: string | undefined): string {
  if (chosen && chosen !== 'auto') return chosen;
  const found = detectText(input);
  if (found === 'xml' || found === 'svg' || found === 'html') return 'xml';
  return found === 'yaml' || found === 'csv' ? found : 'json';
}

export const engine: Engine<GraphOptions | undefined> = (input, options = {}, ctx) => {
  const inputBytes = utf8ByteLength(input);
  if (inputBytes > GRAPH_HARD_BYTES)
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'INPUT_TOO_LARGE',
          message: 'The input is larger than 5 MB.',
          ...textLocation(input, 0),
        },
      ],
    };
  const format = formatOf(input, options.format);
  const converted =
    format === 'yaml'
      ? fromYaml(input, undefined, ctx)
      : format === 'xml'
        ? fromXml(input, undefined, ctx)
        : format === 'csv'
          ? fromCsv(input, undefined, ctx)
          : undefined;
  if (converted && !converted.ok) return converted;
  const parsed = parseDocuments(converted?.output ?? input, { maxNodes: 500_000 }, ctx);
  if (!parsed.ok) return parsed;
  const diagnostics: Diagnostic[] = [...(converted?.diagnostics ?? parsed.diagnostics)];
  const note = (code: string, message: string) =>
    diagnostics.push({ severity: 'info', code, message, ...textLocation(input, 0) });

  const { root } = parsed;
  // A single value gets a box as well.
  const top: Container =
    root.kind === 'array' || root.kind === 'object'
      ? root
      : { kind: 'array', items: [root], offset: root.offset };
  if (NAMES[format]) note('GRAPH_READ_AS', `This was read as ${NAMES[format]}.`);
  const find = options.find?.trim().toLowerCase() ?? '';
  const levels =
    find || options.levels === undefined || options.levels === 'all'
      ? Infinity
      : Number(options.levels) || 1;
  const maxRows = Math.min(500, Math.max(1, Number(options.rows ?? '25') || 25));
  const { boxes, closedByLimit, hiddenRows } = makeBoxes(
    top,
    levels,
    maxRows,
    new Set(options.toggled),
  );
  const total = countContainers(root);
  if (closedByLimit > 0)
    note(
      'GRAPH_BOXES_CLOSED',
      `The picture has room for ${MAX_BOXES} boxes, and the document has ${total.toLocaleString('en-US')}. The deepest ones stay closed.`,
    );
  if (hiddenRows > 0)
    note(
      'GRAPH_ROWS_HIDDEN',
      `Long lists show their first ${maxRows} rows. Change Rows per box to see more.`,
    );

  const matches = (row: Row) =>
    find !== '' &&
    (row.key.toLowerCase().includes(find) || (!row.child && row.full.toLowerCase().includes(find)));
  if (find) {
    const count = boxes.reduce((sum, b) => sum + b.rows.filter(matches).length, 0);
    note(
      'GRAPH_FOUND',
      count === 0
        ? `No name or value in the diagram holds "${find.slice(0, 40)}".`
        : `${count.toLocaleString('en-US')} ${count === 1 ? 'row is' : 'rows are'} marked.`,
    );
  }

  const { width, height } = layOut(boxes);
  const c = COLORS[options.background === 'dark' ? 'dark' : 'light'];
  const lines: SvgNode[] = [];
  const drawn: SvgNode[] = [];
  const hits: SvgNode[] = [];
  const text = (value: string, x: number, y: number, fill: string, bold = false, anchor?: 'end') =>
    el(
      'text',
      {
        x: px(x),
        y: px(y),
        fill,
        'font-weight': bold ? 'bold' : undefined,
        'text-anchor': anchor,
      },
      value,
    );
  for (const b of boxes) {
    const { x, y } = b;
    drawn.push(
      el('rect', {
        x: px(x),
        y: px(y),
        width: b.width,
        height: b.height,
        rx: 6,
        fill: c.box,
        stroke: c.line,
      }),
      el('path', {
        d: `M${px(x + 0.5)} ${px(y + HEAD)}v${6 - HEAD}q0 -5.5 5.5 -5.5h${b.width - 12}q5.5 0 5.5 5.5v${HEAD - 6}z`,
        fill: c.head,
      }),
      text(b.title, x + PAD, y + 19, c.ink, true),
    );
    b.rows.forEach((row, i) => {
      const middle = y + HEAD + 3 + ROW * (i + 0.5);
      const key = clip(row.key, KEY_CHARS);
      const valueX = x + PAD + (places(key) + 2) * CHAR;
      const isBox = row.kind === 'array' || row.kind === 'object';
      if (matches(row))
        drawn.push(
          el('rect', {
            x: px(x + 2),
            y: px(middle - ROW / 2),
            width: b.width - 4,
            height: ROW,
            fill: options.background === 'dark' ? '#6b5900' : '#ffe680',
            'data-found': 'true',
          }),
        );
      drawn.push(
        text(`${key}:`, x + PAD, middle + 4.5, c.key),
        text(row.text, valueX, middle + 4.5, isBox ? c.quiet : c[row.kind as 'string']),
      );
      const open = row.child?.open;
      if (row.child) {
        // The sign says what a press does, so an open box is not told by its line alone.
        const sx = x + b.width - PAD - 1;
        drawn.push(
          el('circle', { cx: px(sx), cy: px(middle), r: 7, fill: c.box, stroke: c.edge }),
          el('path', {
            d: `M${px(sx - 3.5)} ${px(middle)}h7${open ? '' : `M${px(sx)} ${px(middle - 3.5)}v7`}`,
            stroke: c.ink,
            'stroke-width': 1.5,
          }),
        );
      }
      if (open) {
        const from = x + b.width;
        const to = open.x;
        const bend = (to - from) / 2;
        const target = open.y + HEAD / 2;
        lines.push(
          el('path', {
            d: `M${px(from)} ${px(middle)}C${px(from + bend)} ${px(middle)} ${px(to - bend)} ${px(target)} ${px(to)} ${px(target)}`,
            fill: 'none',
            stroke: c.edge,
            'stroke-width': 1.5,
          }),
        );
      }
      hits.push(
        el(
          'rect',
          {
            x: px(x),
            y: px(middle - ROW / 2),
            width: b.width,
            height: ROW,
            fill: 'transparent',
            'data-path': row.child ? row.path : undefined,
            'data-open': row.child ? String(Boolean(open)) : undefined,
          },
          el('title', {}, row.child ? `${row.path} ${row.text}` : `${row.path}\n${row.full}`),
        ),
      );
    });
    if (b.more > 0)
      drawn.push(
        text(
          `… ${b.more.toLocaleString('en-US')} more`,
          x + PAD,
          y + HEAD + 3 + ROW * (b.rows.length + 0.5) + 4.5,
          c.quiet,
        ),
      );
  }
  const background = options.background === 'transparent' ? null : c.page;
  const label = `Diagram of a document with ${total} objects and lists`;
  const tree = figure({ width, height }, label, background, [
    ...lines,
    el('g', { 'font-family': MONO, 'font-size': SIZE }, ...drawn),
  ]);
  const data: GraphResult = {
    svg: svgText(tree),
    tree,
    hits,
    name: 'json-diagram',
    boxes: boxes.length,
    total,
  };
  return {
    ok: true,
    output: `${boxes.length} of ${total} objects and lists drawn`,
    diagnostics,
    stats: { inputBytes, outputBytes: utf8ByteLength(data.svg) },
    data,
  };
};
