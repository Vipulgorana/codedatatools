// Draws the picture of every tool on the homepage. See docs/DESIGN.md §3.9 and ADR-105.
//   node scripts/build-tool-pictures.mjs  → writes src/icons/tool-pictures.svg
// One file with a <symbol> per tool, 56×56 units, named after the tool's address. Shapes are shared
// between tools that work with the same thing: a sheet is a document, a frame with hills is a
// picture, braces are JSON. Letters are outlines, because a page's fonts do not reach this file.
//   design/tool-pictures/letters.json: outlines of Inter ExtraBold and JetBrains Mono ExtraBold
//   (OFL-1.1), 1000 units per em, as [width, path].
import { readFileSync, writeFileSync } from 'node:fs';

const letters = JSON.parse(readFileSync('design/tool-pictures/letters.json', 'utf8'));

const RED = '#e0402f';
const GREEN = '#0b8f62';
const BLUE = '#2f62ee';
const ORANGE = '#d0650a';
const PURPLE = '#8548d6';
const TEAL = '#0f819f';
const PINK = '#cf3580';
const EXCEL = '#187a45';
const SUN = '#ffe08a';
const PALE = {
  [RED]: '#f59a8f',
  [GREEN]: '#7cc7ab',
  [BLUE]: '#9db6fa',
  [ORANGE]: '#eeb27c',
  [PURPLE]: '#c6a5f0',
  [TEAL]: '#86c5d6',
  [PINK]: '#f0a0c6',
  [EXCEL]: '#8cc9a5',
};
/** Text color of the page, and the background the picture stands on: both follow the theme. */
const INK = 'currentColor';
const GROUND = 'var(--cdt-surface, #fff)';
/** For letters on a pale color, which looks the same in both themes. */
const DARK = '#111827';

const n = (v) => String(Math.round(v * 100) / 100);
const el = (tag, attrs, inner = '') =>
  `<${tag}${Object.entries(attrs)
    .map(([k, v]) => ` ${k}="${typeof v === 'number' ? n(v) : v}"`)
    .join('')}${inner ? `>${inner}</${tag}>` : '/>'}`;

/** Letters, centred on x unless `left`, with y as the baseline. */
function text(value, x, y, size, fill = '#fff', { font = 'sans', left = false, tight = 0 } = {}) {
  let pen = 0;
  const parts = [...value].map((c) => {
    if (c === ' ') {
      pen += 280;
      return '';
    }
    const [width, d] = letters[font][c];
    const at = pen;
    pen += width - tight;
    return at ? el('path', { transform: `translate(${n(at)})`, d }) : el('path', { d });
  });
  const s = size / 1000;
  const start = left ? x : x - ((pen + tight) * s) / 2;
  return el('g', { fill, transform: `translate(${n(start)} ${n(y)})scale(${s})` }, parts.join(''));
}
const mono = (value, x, y, size, fill, o) => text(value, x, y, size, fill, { font: 'mono', ...o });

const box = (x, y, width, height, fill, rx = 0, more = {}) =>
  el('rect', { x, y, width, height, ...(rx ? { rx } : {}), fill, ...more });
const dot = (cx, cy, r, fill, more = {}) => el('circle', { cx, cy, r, fill, ...more });
const shape = (d, fill, more = {}) => el('path', { d, fill, ...more });
const line = (d, stroke = INK, width = 4, more = {}) =>
  el('path', {
    d,
    stroke,
    'stroke-width': width,
    fill: 'none',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    ...more,
  });
const move = (x, y, inner, turn = '') =>
  el('g', { transform: `translate(${x} ${y})${turn}` }, inner);
/** A gap in the background's color, so that what lies in front stands apart. */
const EDGE = { stroke: GROUND, 'stroke-width': 2.5 };

/** A document with a folded corner. */
function sheet(x, y, color, label = '', { w = 34, h = 43, edge = false, on = '#fff' } = {}) {
  const f = 10;
  return move(
    x,
    y,
    shape(
      `M4 0H${w - f}L${w} ${f}V${h - 4}a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4V4a4 4 0 0 1 4-4Z`,
      color,
      edge ? EDGE : {},
    ) +
      shape(`M${w - f} 0V${f - 3}a3 3 0 0 0 3 3H${w}Z`, '#fff', { opacity: 0.45 }) +
      (label ? text(label, w / 2, h - 9, label.length > 3 ? 10.5 : 12.5, on) : ''),
  );
}
/** From one kind of file to another. */
const convert = (from, fromColor, to, toColor) =>
  sheet(1, 1, PALE[fromColor] ?? fromColor) +
  text(from, 15.5, 17, from.length > 3 ? 9 : 10.5, DARK) +
  sheet(21, 18, toColor, to, { h: 37, edge: true });

/** A picture: sun and hills in a frame. */
const photo = (x, y, w, h, { color = GREEN, edge = false, hills = '#fff', sun = SUN } = {}) =>
  move(
    x,
    y,
    box(0, 0, w, h, color, 5, edge ? EDGE : {}) +
      dot(w * 0.28, h * 0.3, h * 0.11, sun) +
      shape(
        `M4 ${n(h - 5)}l${n(w * 0.27)}-${n(h * 0.38)} ${n(w * 0.17)} ${n(h * 0.2)} ${n(w * 0.19)}-${n(h * 0.3)} ${n(w * 0.37 - 8)} ${n(h * 0.48)}Z`,
        hills,
      ),
  );

/** A table with a head and three rows. */
const table = (x, y, w, h, color, edge = false) =>
  move(
    x,
    y,
    box(0, 0, w, h, color, 5, edge ? EDGE : {}) +
      [0, 1, 2]
        .flatMap((r) =>
          [0, 1].map((c) =>
            box(4 + (c * (w - 5)) / 2, h * (0.32 + r * 0.21), (w - 11) / 2, h * 0.15, '#fff', 1),
          ),
        )
        .join(''),
  );

const braces = (color = BLUE, inner = '') =>
  line('M17 6h-3c-4 0-6 2-6 6v8c0 5-2 8-6 8 4 0 6 3 6 8v8c0 4 2 6 6 6h3', color, 6) +
  line('M39 6h3c4 0 6 2 6 6v8c0 5 2 8 6 8-4 0-6 3-6 8v8c0 4-2 6-6 6h-3', color, 6) +
  inner;
const tags = (color, inner = '') => line('M15 13 3 28l12 15M41 13l12 15-12 15', color, 6) + inner;

/** A small round sign on the lower right corner. */
const sign = (inner, fill = INK) => dot(43, 43, 12, fill, EDGE) + inner;
const onSign = (d, width = 3.5) => line(d, GROUND, width);
const CHECK = sign(line('m37.500 43.500 4 4 7.500-8.500', '#fff', 3.5), '#14854a');
const SEARCH = sign(
  dot(42, 42, 4.5, 'none', { stroke: GROUND, 'stroke-width': 3 }) + onSign('m46 46 3 3', 3),
);
const SMALLER = sign(
  onSign(
    'M43 35.500v5M40.500 38.500l2.500 2.500 2.500-2.500M43 50.500v-5M40.500 47.500 43 45l2.500 2.500',
    2.6,
  ),
);
const lock = (open) =>
  sign(
    box(37.5, 42, 11, 8, GROUND, 2) +
      line(
        open
          ? 'M39.500 42v-3a3.500 3.500 0 0 1 6.500-1.500'
          : 'M39.500 42v-3a3.500 3.500 0 0 1 7 0v3',
        GROUND,
        2.4,
      ),
  );
const TURN = sign(line('M48.500 43a5.500 5.500 0 1 1-2-4.200M47.500 35.500v4h-4', GROUND, 2.6));

const clock = (color = TEAL, hands = 'M28 14v15l9 6') =>
  dot(28, 28, 25, color) + line(hands, '#fff');
const calendar = (color, inner) =>
  box(3, 7, 50, 46, PALE[color], 6) +
  shape('M9 7h38a6 6 0 0 1 6 6v8H3v-8a6 6 0 0 1 6-6Z', color) +
  line('M16 3v8M40 3v8') +
  inner;
/** The same thing written in two ways. */
const pair = (a, b, color, { size = 17, font = 'mono', low = size } = {}) =>
  box(1, 3, 38, 24, PALE[color], 6) +
  text(a, 20, 15 + size * 0.36, size, DARK, { font }) +
  box(15, 28, 40, 25, color, 6, EDGE) +
  text(b, 35, 40.5 + low * 0.36, low, '#fff', { font });
/** Code of a language, made from braces. */
const language = (label, color) =>
  move(0, 0, braces(PALE[BLUE]), 'scale(.62)') +
  box(13, 23, 43, 31, color, 6, EDGE) +
  text(label, 34.5, 45, label.length > 2 ? 15 : 19);
const bars = (heights, colors) =>
  heights.map((h, i) => box(3 + i * 18, 52 - h, 12, h, colors[i], 2.5)).join('');
const rows = (list) => list.map(([y, w, color]) => line(`M4 ${y}h${w}`, color, 6)).join('');
const browser = (color, inner) =>
  box(1, 5, 54, 46, color, 6) +
  dot(8, 12, 2, '#fff') +
  dot(14, 12, 2, '#fff') +
  dot(20, 12, 2, '#fff') +
  shape('M5 18h46v27a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2Z', '#fff') +
  inner;
const cylinder = (color) =>
  shape('M4 12v32c0 5 10 9 22 9s22-4 22-9V12Z', color) +
  el('ellipse', { cx: 26, cy: 12, rx: 22, ry: 9, fill: PALE[color] }) +
  line('M4 24c0 5 10 9 22 9s22-4 22-9M4 35c0 5 10 9 22 9s22-4 22-9', '#fff', 2.5);
const field = (y, inner, fill = INK) => box(1, y, 54, 24, fill, 6) + inner;
const die = (x, y, size, color, spots, edge = false) =>
  move(
    x,
    y,
    box(0, 0, size, size, color, 7, edge ? EDGE : {}) +
      spots.map(([a, b]) => dot(a * size, b * size, size * 0.09, '#fff')).join(''),
  );
const nodes = (color) =>
  line('M28 15v12M12 40V28h32v12', INK, 3) +
  box(18, 2, 20, 15, color, 4) +
  box(1, 38, 20, 15, PALE[color], 4) +
  box(35, 38, 20, 15, PALE[color], 4);
const finder = (x, y) =>
  box(x, y, 17, 17, INK, 2) + box(x + 3.5, y + 3.5, 10, 10, GROUND) + box(x + 6, y + 6, 5, 5, INK);
const QR =
  finder(3, 3) +
  finder(36, 3) +
  finder(3, 36) +
  shape(
    'M24 3h5v5h-5zM29 11h4v6h-4zM24 14h5v9h-5zM3 24h7v5H3zM14 24h6v4h-6zM24 27h9v5h-9zM37 24h6v6h-6zM47 24h6v9h-6zM24 36h5v6h-5zM33 36h8v5h-8zM45 37h8v5h-8zM29 45h7v8h-7zM40 45h5v8h-5zM49 46h4v7h-4z',
    INK,
  );

const PICTURES = {
  // PDF
  'add-page-numbers-to-pdf':
    sheet(8, 2, RED, '', { w: 40, h: 52 }) +
    box(14, 32, 28, 15, '#fff', 4) +
    text('1 2 3', 28, 43.5, 11, DARK),
  'compress-pdf': sheet(11, 6.5, RED, 'PDF') + line('M3 2h50M3 54h50'),
  'crop-pdf': sheet(13, 6, PALE[RED]) + line('M11 1v43h44M1 11h43v44', INK, 4),
  'edit-pdf-metadata':
    sheet(4, 2, RED, '', { h: 48, w: 38 }) +
    line('M12 16h12M12 25h20M12 34h12', '#fff', 3.5) +
    sign(dot(43, 38, 2, GROUND) + onSign('M43 43.500v5')),
  'extract-images-from-pdf':
    sheet(1, 1, RED, '', { w: 38, h: 48 }) + photo(17, 20, 38, 33, { edge: true }),
  'flatten-pdf':
    shape('m28 26 26 13-26 13L2 39Z', PALE[RED]) +
    shape('m28 15 26 13-26 13L2 28Z', '#ec6f61', EDGE) +
    shape('m28 4 26 13-26 13L2 17Z', RED, EDGE),
  'markdown-to-pdf': convert('MD', PURPLE, 'PDF', RED),
  'merge-pdf': sheet(2, 1, PALE[RED]) + sheet(20, 11, RED, 'PDF', { edge: true }),
  'organize-pdf':
    [
      [3, 2, PALE[RED]],
      [3, 30, PALE[RED]],
      [33, 30, PALE[RED]],
    ]
      .map(([x, y, c]) => box(x, y, 20, 24, c, 4))
      .join('') + move(35, 1, box(0, 0, 20, 24, RED, 4), 'rotate(9)'),
  'pdf-pages-per-sheet':
    box(3, 2, 50, 52, PALE[RED], 5) +
    [
      [8, 7],
      [30, 7],
      [8, 30],
      [30, 30],
    ]
      .map(([x, y], i) => box(x, y, 18, 19, RED, 3) + text(String(i + 1), x + 9, y + 14, 12))
      .join(''),
  'pdf-to-jpg': convert('PDF', RED, 'JPG', GREEN),
  'pdf-to-text': convert('PDF', RED, 'TXT', PURPLE),
  'protect-pdf': sheet(4, 1, RED, '', { w: 38, h: 48 }) + text('PDF', 20, 27, 13) + lock(false),
  'redact-pdf':
    sheet(8, 2, RED, '', { w: 40, h: 52 }) +
    line('M16 17h10M16 40h16', '#fff', 4) +
    box(13, 23, 30, 11, DARK, 2),
  'rotate-pdf': sheet(4, 1, RED, '', { w: 38, h: 48 }) + text('PDF', 20, 27, 13) + TURN,
  'sign-pdf':
    sheet(3, 2, RED, '', { w: 38, h: 50 }) +
    line('M9 43c7-14 11-16 10-8s6 2 8-2 4 6 9 3', '#fff', 3) +
    shape('m35 30 13-15 7 6-13 15-9 3Z', INK, EDGE),
  'split-pdf':
    sheet(9, 0, RED, '', { w: 38, h: 23 }) +
    box(9, 33, 38, 22, PALE[RED], 4) +
    line('M2 28h52', INK, 3, { 'stroke-dasharray': '5 6' }),
  'text-to-pdf': convert('TXT', PURPLE, 'PDF', RED),
  'unlock-pdf':
    sheet(4, 1, PALE[RED], '', { w: 38, h: 48 }) + text('PDF', 20, 27, 13, DARK) + lock(true),
  'watermark-pdf':
    sheet(8, 2, RED, '', { w: 40, h: 52 }) +
    move(28, 32, text('COPY', 0, 5, 14, '#fff'), 'rotate(-38)'),

  // Images
  'black-and-white-image': dot(28, 28, 25, INK) + shape('M28 8a20 20 0 0 1 0 40Z', GROUND),
  'blur-image':
    photo(2, 6, 52, 44) +
    [0, 1, 2, 3]
      .flatMap((c) =>
        [0, 1, 2].map((r) =>
          box(26 + c * 7, 27 + r * 7, 7, 7, (c + r) % 2 ? PALE[GREEN] : '#d9efe6'),
        ),
      )
      .join(''),
  'change-image-dpi':
    photo(1, 3, 42, 34) + box(17, 32, 39, 22, INK, 5, EDGE) + text('DPI', 36.5, 48.5, 15, GROUND),
  'collage-maker':
    box(2, 3, 24, 30, GREEN, 4) +
    box(30, 3, 24, 16, SUN, 4) +
    box(2, 37, 24, 16, PALE[GREEN], 4) +
    box(30, 23, 24, 30, INK, 4),
  'crop-image': photo(12, 12, 32, 32) + line('M9 1v46h46M1 9h46v46'),
  'gif-compressor':
    box(9, 12, 38, 32, PINK, 6) +
    text('GIF', 28, 34, 16) +
    line('m1 3 7 7M55 3l-7 7M1 53l7-7M55 53l-7-7'),
  'gif-maker':
    box(1, 3, 44, 36, PALE[PINK], 6) + box(9, 11, 44, 36, PINK, 6, EDGE) + text('GIF', 31, 35, 18),
  'heic-to-jpg': convert('HEIC', GREEN, 'JPG', GREEN),
  'image-color-picker':
    photo(1, 3, 44, 38) +
    dot(42, 42, 12, INK, EDGE) +
    dot(42, 42, 8, '#ff5a6e', { stroke: GROUND, 'stroke-width': 2.5 }),
  'image-compressor': photo(9, 12, 38, 32) + line('m1 3 7 7M55 3l-7 7M1 53l7-7M55 53l-7-7'),
  'image-converter': convert('PNG', TEAL, 'WebP', GREEN),
  'remove-image-metadata': photo(1, 3, 44, 38) + sign(onSign('m39 39 8 8M47 39l-8 8')),
  'image-resizer':
    box(2, 3, 51, 46, 'none', 5, {
      stroke: GREEN,
      'stroke-width': 2.5,
      'stroke-dasharray': '5 4',
    }) +
    photo(1, 21, 32, 29) +
    line('m36 25 9-9M36.500 14.500H46.500V24.500'),
  'images-to-pdf': photo(1, 1, 38, 31) + sheet(21, 12, RED, 'PDF', { edge: true }),
  'merge-images':
    photo(1, 13, 26, 30) + photo(29, 13, 26, 30, { color: TEAL }) + line('M28 2v6M28 48v6'),
  'passport-photo-maker':
    box(7, 2, 42, 52, '#bfe6d6', 5) +
    dot(28, 21, 9, GREEN) +
    shape('M12 54c0-13 7-20 16-20s16 7 16 20Z', GREEN),
  'png-to-ico': convert('PNG', GREEN, 'ICO', TEAL),
  'rotate-image': photo(1, 3, 44, 38) + TURN,
  'add-border-to-image': box(2, 6, 52, 44, GREEN, 6) + photo(11, 15, 34, 26),
  'make-background-transparent':
    box(3, 3, 25, 25, PALE[GREEN], 3) +
    box(28, 28, 25, 25, PALE[GREEN], 3) +
    dot(28, 28, 17, GREEN),
  'meme-maker': photo(2, 2, 52, 52) + text('LOL', 28, 17, 14),
  'zip-maker':
    box(11, 2, 34, 52, TEAL, 6) +
    line('M28 8v4M28 18v4M28 28v4', GROUND, 6) +
    box(22, 36, 12, 12, GROUND, 3),
  'extract-audio-from-video':
    box(1, 3, 36, 30, INK, 6) +
    shape('M14 11v14l12-7Z', GROUND) +
    line('M32 40v8M39 34v20M46 38v12M53 42v4', PINK, 4.5),
  'mute-video':
    box(2, 6, 52, 44, INK, 7) +
    shape('M13 23h7l9-8v26l-9-8h-7Z', GROUND) +
    line('m34 22 12 12m0-12-12 12', PINK, 4.5),
  'trim-video':
    box(2, 12, 52, 32, INK, 6) +
    box(16, 12, 24, 32, TEAL) +
    line('M16 6v44M40 6v44', PINK, 4) +
    shape('M24 21v14l11-7Z', GROUND),
  'resize-video':
    box(2, 4, 52, 40, PALE[TEAL], 7) +
    box(20, 22, 34, 30, INK, 6, EDGE) +
    shape('M31 30v14l12-7Z', GROUND),
  'compress-video':
    box(8, 14, 40, 28, INK, 6) +
    shape('M22 21v14l12-7Z', GROUND) +
    line('M28 1v8m-5-4 5 5 5-5M28 55v-8m-5 4 5-5 5 5', PINK, 4),
  'round-image-corners':
    el('path', { d: 'M4 4h26a22 22 0 0 1 22 22v26H4Z', fill: GREEN }) +
    line('M30 4a22 22 0 0 1 22 22', INK, 5) +
    shape('m9 46 13-17 8 9 6-8 10 16Z', '#fff'),
  'signature-maker':
    line('M4 38C12 12 24 4 21 22S10 46 24 32s10 10 16 2 6 2 12-1', INK, 4.5) +
    line('M4 50h48', PALE[GREEN], 4),
  'split-image': photo(3, 5, 50, 46) + line('M28 2v52M0 28h56', GROUND, 4),
  'video-to-gif':
    box(1, 3, 42, 34, INK, 6) +
    shape('M17 12v16l14-8Z', GROUND) +
    box(17, 28, 39, 25, PINK, 5, EDGE) +
    text('GIF', 36.5, 46, 15.5),
  'lottie-viewer':
    line('M5 42C9 14 21 14 25 42', PALE[TEAL], 4) +
    line('M25 42C28 26 35 23 38 30', PALE[TEAL], 4) +
    line('M4 50h48', INK, 4) +
    dot(42, 21, 13, TEAL, EDGE) +
    shape('M38 14.500v13l10.500-6.500Z', '#fff'),
  'watermark-image':
    photo(2, 5, 52, 46, { hills: PALE[GREEN], sun: PALE[GREEN] }) +
    move(28, 28, text('COPY', 0, 6, 17), 'rotate(-28)'),

  // JSON
  'csv-to-json': convert('CSV', ORANGE, 'JSON', BLUE),
  'json-diff':
    box(1, 4, 25, 48, '#fbd5d0', 5) +
    box(30, 4, 25, 48, '#c4ecdc', 5) +
    line('M8 28h11', RED) +
    line('M37 28h11M42.500 22.500v11', GREEN),
  'json-escape': box(1, 9, 54, 38, BLUE, 7) + mono('\\"', 28, 38, 32),
  'json-formatter': braces(BLUE, line('M22 18h12M25 28h10M22 38h12', INK, 3.5)),
  'json-minifier': braces(BLUE, line('M28 12v9M24 18l4 4 4-4M28 44v-9M24 38l4-4 4 4', INK, 3.5)),
  'json-repair': braces(BLUE, line('m22 34 12-12M33.500 16.500l-1.500 6 6-1.500', INK, 4.5)),
  'json-schema-generator':
    move(0, 0, braces(), 'scale(.9)') + sign(onSign('M43 37.500v11M37.500 43h11')),
  'json-schema-validator': nodes(BLUE) + CHECK,
  'json-to-csharp': language('C#', '#7d3fb3'),
  'json-to-csv': convert('JSON', BLUE, 'CSV', ORANGE),
  'json-to-dart': language('Dart', '#0a75b5'),
  'json-to-excel': convert('JSON', BLUE, 'XLS', EXCEL),
  'json-to-rust': language('Rs', '#a4511f'),
  'xml-to-csv': convert('XML', TEAL, 'CSV', ORANGE),
  'xml-to-excel': convert('XML', TEAL, 'XLS', EXCEL),
  'excel-to-xml': convert('XLS', EXCEL, 'XML', TEAL),
  'csv-splitter': convert('CSV', ORANGE, 'CSV', ORANGE),
  'excel-splitter': convert('XLS', EXCEL, 'XLS', EXCEL),
  'mock-data-generator':
    move(0, 0, braces(), 'scale(.9)') + sign(line('M37.500 43h11M43 37.500v11', '#fff', 3.5)),
  'json-to-go': language('Go', '#0b8aa6'),
  'json-to-java': language('Java', '#c2541b'),
  'json-to-kotlin': language('Kt', '#8a45c7'),
  'json-to-python': language('Py', '#2f6da3'),
  'json-to-toml': convert('JSON', BLUE, 'TOML', PURPLE),
  'json-to-typescript': language('TS', '#2b6cc4'),
  'json-to-xml': convert('JSON', BLUE, 'XML', TEAL),
  'json-to-yaml': convert('JSON', BLUE, 'YAML', PINK),
  'json-unescape': box(1, 9, 54, 38, PALE[BLUE], 7) + mono('"', 28, 42, 40, DARK),
  'json-validator': move(0, 0, braces(), 'scale(.9)') + CHECK,
  'json-viewer':
    line('M8 8v38h12M8 27h12', INK, 3) +
    box(1, 2, 28, 12, BLUE, 4) +
    box(20, 21, 34, 12, PALE[BLUE], 4) +
    box(20, 40, 26, 12, PALE[BLUE], 4),
  'json-visualizer':
    line('M14 28 42 10M14 28h28M14 28l28 18', INK, 3) +
    dot(13, 28, 11, BLUE) +
    dot(45, 9, 8, PALE[BLUE]) +
    dot(45, 28, 8, PALE[BLUE]) +
    dot(45, 47, 8, PALE[BLUE]),
  'jsonl-viewer': [4, 22, 40]
    .map(
      (y) =>
        box(1, y, 54, 14, y === 4 ? BLUE : PALE[BLUE], 4) +
        mono('{ }', 13, y + 10.5, 11, y === 4 ? '#fff' : DARK) +
        line(`M26 ${y + 7}h22`, y === 4 ? '#fff' : BLUE, 3),
    )
    .join(''),
  'jsonpath-tester': move(0, 0, box(1, 4, 48, 40, BLUE, 7) + mono('$.', 25, 34, 28)) + SEARCH,
  'toml-to-json': convert('TOML', PURPLE, 'JSON', BLUE),

  // Tables and charts
  'csv-to-excel': convert('CSV', ORANGE, 'XLS', EXCEL),
  'csv-to-markdown': convert('CSV', ORANGE, 'MD', PURPLE),
  'csv-to-sql': convert('CSV', ORANGE, 'SQL', TEAL),
  'csv-viewer': table(2, 5, 52, 46, ORANGE),
  'excel-to-csv': convert('XLS', EXCEL, 'CSV', ORANGE),
  'bar-graph-maker':
    bars([18, 34, 46], [PALE[ORANGE], ORANGE, PALE[ORANGE]]) + line('M2 54h52', INK, 3),
  'chart-maker': bars([24, 38, 49], [PALE[ORANGE], ORANGE, INK]),
  'line-graph-maker':
    line('M3 3v50h50', PALE[ORANGE], 4) +
    line('m12 38 11-14 10 8L50 10', ORANGE, 5) +
    dot(23, 24, 4, INK) +
    dot(33, 32, 4, INK) +
    dot(50, 10, 4, INK),
  'pie-chart-maker':
    dot(27, 29, 24, PALE[ORANGE]) +
    shape('M27 29V5a24 24 0 0 0-20.800 36Z', INK) +
    shape('M31 25V1a24 24 0 0 1 24 24Z', ORANGE),
  'venn-diagram-maker':
    dot(20, 28, 18, ORANGE) +
    dot(36, 28, 18, PALE[ORANGE]) +
    shape('M28 11.900a18 18 0 0 1 0 32.200 18 18 0 0 1 0-32.200Z', INK),
  'word-cloud-generator':
    text('data', 28, 32, 23, ORANGE) +
    text('word', 16, 13, 12, INK) +
    text('text', 44, 12, 10, PALE[ORANGE]) +
    text('list', 11, 48, 13, PALE[ORANGE]) +
    text('cloud', 39, 48, 12, INK),

  // Text and encoding
  'case-converter': text('A', 16, 42, 42, PURPLE) + text('a', 42, 42, 36, INK),
  'fancy-text-generator':
    el('g', { transform: 'translate(3 0)skewX(-12)' }, text('F', 27, 44, 46, PURPLE)) +
    shape('M44 4l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z', '#f2b92e') +
    shape('m46 33 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z', '#f2b92e'),
  'invisible-character':
    box(6, 6, 44, 44, 'none', 6, { stroke: PURPLE, 'stroke-width': 4, 'stroke-dasharray': '7 6' }) +
    line('M28 18v20', INK, 4),
  'invisible-character-detector':
    box(3, 3, 42, 42, 'none', 6, { stroke: PURPLE, 'stroke-width': 4, 'stroke-dasharray': '7 6' }) +
    SEARCH,
  'morse-code-translator':
    dot(8, 16, 6, PURPLE) +
    line('M24 16h24', PURPLE, 11) +
    line('M8 39h18', INK, 11) +
    dot(43, 39, 6, INK),
  'remove-duplicate-lines':
    rows([
      [8, 46, PURPLE],
      [22, 46, PALE[PURPLE]],
      [36, 46, PURPLE],
      [50, 28, PURPLE],
    ]) + line('M1 22h54', INK, 2.5),
  'text-diff': rows([
    [8, 48, PALE[PURPLE]],
    [22, 34, RED],
    [35, 44, GREEN],
    [49, 26, PALE[PURPLE]],
  ]),
  'text-repeater':
    text('Aa', 20, 20, 22, PALE[PURPLE]) +
    text('Aa', 28, 36, 22, '#a573e2') +
    text('Aa', 36, 52, 22, PURPLE),
  'word-counter':
    text('Aa', 22, 32, 36, PURPLE) +
    box(15, 35, 41, 20, INK, 5, EDGE) +
    text('123', 35.5, 50, 14, GROUND),
  'base64-decoder': pair('SGk=', 'Hi', PURPLE, { size: 13, low: 18 }),
  'base64-encoder': pair('Hi', 'SGk=', PURPLE, { size: 18, low: 13 }),
  'base64-to-image':
    box(1, 1, 38, 24, PALE[PURPLE], 6) +
    mono('64', 20, 19, 17, DARK) +
    photo(15, 22, 40, 32, { edge: true }),
  'base64-to-pdf':
    box(1, 1, 36, 24, PALE[PURPLE], 6) +
    mono('64', 12, 18, 15, DARK) +
    sheet(22, 13, RED, 'PDF', { edge: true }),
  'binary-translator': pair('0110', 'A', PURPLE, { size: 14, low: 20 }),
  'caesar-cipher':
    dot(28, 28, 26, PURPLE) +
    dot(28, 28, 15, '#fff') +
    text('A', 28, 34.5, 18, DARK) +
    [0, 45, 90, 135, 180, 225, 270, 315]
      .map((a) =>
        el('circle', { cx: 28, cy: 7.5, r: 2.3, fill: '#fff', transform: `rotate(${a} 28 28)` }),
      )
      .join(''),
  'hex-to-text': pair('48 69', 'Hi', PURPLE, { size: 11.5, low: 18 }),
  'image-to-base64':
    photo(1, 1, 40, 32) + box(15, 29, 40, 25, PURPLE, 6, EDGE) + mono('64', 35, 48, 18),
  'jwt-decoder':
    box(1, 5, 54, 46, INK, 7) +
    line('M12 17h17', '#f2587d', 7) +
    line('M12 28h31', '#9a5cf0', 7) +
    line('M12 39h23', '#1fb4d2', 7),
  'jwt-encoder':
    box(1, 3, 48, 42, INK, 7) +
    line('M11 14h14', '#f2587d', 6) +
    line('M11 24h26', '#9a5cf0', 6) +
    line('M11 34h15', '#1fb4d2', 6) +
    lock(false)
      .replace('fill="currentColor"', `fill="${PURPLE}"`)
      .replaceAll('fill="var(--cdt-surface, #fff)"', 'fill="#fff"'),
  'url-decoder': pair('%26', '&', PURPLE, { size: 16, low: 19 }),
  'url-encoder': pair('&', '%26', PURPLE, { size: 18, low: 17 }),

  // Developer utilities
  'age-calculator':
    line('M28 5v9', '#f2b92e', 5) +
    box(5, 30, 46, 23, TEAL, 5) +
    box(12, 17, 32, 15, PALE[TEAL], 4) +
    line('M6 39c5 5 8 5 11 0 4 5 8 5 11 0 4 5 8 5 11 0 4 5 8 5 11 0', '#fff', 3),
  'ascii-table': table(1, 3, 44, 40, TEAL) + sign(mono('A', 43, 48.5, 15, GROUND)),
  'aspect-ratio-calculator':
    box(2, 8, 52, 40, PALE[TEAL], 5) +
    text('16:9', 28, 34, 17, DARK) +
    line('M8 20v-6h6M48 36v6h-6', INK, 3.5),
  'chmod-calculator': box(1, 14, 54, 28, INK, 6) + mono('rwx', 28, 34, 21, GROUND),
  'cron-expression-parser':
    clock() + box(6, 34, 50, 20, INK, 5, EDGE) + mono('0 9 *', 31, 48.5, 13, GROUND),
  'curl-converter':
    box(1, 6, 54, 44, INK, 7) +
    line('m10 18 8 8-8 8', '#2fc79a', 4.5) +
    line('M25 36h16', GROUND, 4.5),
  'data-size-converter': pair('KB', 'MB', TEAL, { font: 'sans' }),
  'date-calculator': calendar(TEAL, line('M17 37h10M22 32v10M33 37h8', DARK, 4)),
  'hash-generator': mono('#', 28, 48, 58, TEAL),
  'hex-calculator':
    box(5, 2, 46, 52, TEAL, 6) +
    box(11, 8, 34, 12, '#fff', 3) +
    mono('FF', 37, 18, 11, DARK) +
    [0, 1, 2]
      .flatMap((c) =>
        [0, 1].map((r) => box(11 + c * 12.5, 26 + r * 12, 9, 8, c === 2 ? SUN : '#fff', 2)),
      )
      .join(''),
  'http-status-codes': browser(TEAL, text('404', 28, 40, 20, DARK)),
  'keyboard-tester':
    box(1, 11, 54, 34, INK, 6) +
    [0, 1, 2, 3]
      .flatMap((c) =>
        [0, 1].map((r) =>
          box(7 + c * 11, 17 + r * 8, 8, 5.5, c === 1 && r === 0 ? '#2fc79a' : GROUND, 1.5),
        ),
      )
      .join('') +
    box(15, 34, 26, 5.5, GROUND, 1.5),
  'mermaid-editor':
    line('M28 14v8M28 34v6M40 28h8v18h-8', INK, 3) +
    box(16, 1, 24, 14, TEAL, 4) +
    shape('m28 19 13 9-13 9-13-9Z', PINK) +
    box(16, 40, 24, 14, PALE[TEAL], 4),
  'number-base-converter': pair('255', 'FF', TEAL),
  'password-strength-checker':
    field(3, [13, 24, 35].map((x) => dot(x, 15, 3.6, GROUND)).join('')) +
    line('M4 40h12M22 40h12', '#2fa36f', 7) +
    line('M40 40h12', '#cbd5e1', 7),
  'qr-code-scanner':
    line('M3 14V3h11M42 3h11v11M53 42v11H42M14 53H3V42', TEAL, 5) + move(12, 12, QR, 'scale(.57)'),
  'regex-tester': mono('.*', 28, 50, 46, TEAL) + box(2, 42, 52, 9, TEAL, 2, { opacity: 0.22 }),
  'roman-numeral-converter': pair('XIV', '14', TEAL, { font: 'sans', size: 16, low: 18 }),
  'subnet-calculator':
    line('M28 16v12M9 40V28h38v12M28 28v12', INK, 3) +
    box(15, 2, 26, 16, TEAL, 4) +
    text('/24', 28, 14.5, 12) +
    [1, 20.5, 40].map((x) => box(x, 38, 15, 15, PALE[TEAL], 4)).join(''),
  'time-zone-converter':
    dot(21, 21, 20, PALE[TEAL]) +
    line('M21 11v11h8', DARK, 3.5) +
    dot(38, 38, 17, TEAL, EDGE) +
    line('M38 29v9l-6 5', '#fff', 3.5),
  'unix-timestamp-converter': clock(),
  'uuid-decoder':
    [4, 17, 30]
      .map((y, i) => line(`M4 ${y + 2}h${[44, 30, 38][i]}`, i === 1 ? TEAL : PALE[TEAL], 7))
      .join('') + SEARCH,

  // Generators
  'audio-cutter':
    [
      [4, 14],
      [13, 30],
      [22, 44],
    ]
      .map(([x, h]) => line(`M${x} ${28 - h / 2}v${h}`, TEAL, 5))
      .join('') +
    line('M31 2v52', INK, 3, { 'stroke-dasharray': '4 6' }) +
    [
      [40, 34],
      [49, 18],
    ]
      .map(([x, h]) => line(`M${x} ${28 - h / 2}v${h}`, PALE[TEAL], 5))
      .join(''),
  'barcode-generator':
    [
      [2, 4],
      [9, 2],
      [14, 6],
      [23, 2],
      [28, 4],
      [35, 2],
      [40, 7],
      [51, 3],
    ]
      .map(([x, w]) => box(x, 6, w, 36, INK))
      .join('') + text('0 1 2 3 4', 28, 53, 10, INK),
  'bcrypt-generator': mono('#', 22, 44, 52, TEAL) + lock(false),
  'discord-timestamp':
    shape(
      'M9 4h38a7 7 0 0 1 7 7v25a7 7 0 0 1-7 7H25L12 54V43H9a7 7 0 0 1-7-7V11a7 7 0 0 1 7-7Z',
      '#5865f2',
    ) +
    dot(28, 23.5, 12, '#fff') +
    line('M28 16.500v7.500h5', DARK, 3),
  'lorem-ipsum-generator':
    text('Lo', 17, 21, 24, TEAL) +
    rows([
      [31, 48, PALE[TEAL]],
      [42, 48, PALE[TEAL]],
      [53, 28, PALE[TEAL]],
    ]) +
    line('M38 8h14M38 19h14', PALE[TEAL], 6),
  'password-generator': field(
    16,
    [12, 23, 34].map((x) => mono('*', x, 36, 24, GROUND)).join('') +
      line('M45 21v14', '#2fc79a', 3.5),
  ),
  'qr-code-generator': QR,
  'random-number-generator':
    die(1, 1, 34, TEAL, [
      [0.28, 0.28],
      [0.72, 0.72],
      [0.5, 0.5],
    ]) +
    die(23, 23, 32, INK, [], true) +
    [
      [31, 31],
      [47, 31],
      [31, 47],
      [47, 47],
    ]
      .map(([x, y]) => dot(x, y, 3, GROUND))
      .join(''),
  'random-string-generator':
    mono('x7', 18, 24, 25, TEAL) +
    mono('Kq', 38, 48, 25, INK) +
    line('M42 8h9v9M14 48H5v-9', PALE[TEAL], 4),
  'uuid-generator':
    box(1, 11, 54, 34, TEAL, 6) +
    line('M9 22h12M27 22h7M40 22h7', '#fff', 5) +
    line('M9 34h7M22 34h25', PALE[TEAL], 5),

  // HTML, CSS and SVG
  'html-entity-decoder': pair('&lt;', '<', PINK, { size: 13.5, low: 20 }),
  'html-entity-encoder': pair('<', '&lt;', PINK, { size: 20, low: 14 }),
  'html-formatter': tags(PINK, line('m32 10-8 36', INK, 5)),
  'html-to-markdown': convert('HTML', PINK, 'MD', PURPLE),
  'html-viewer': browser(
    PINK,
    line('M13 26h30', PINK, 5) + line('M13 35h22M13 41h26', PALE[PINK], 3.5),
  ),
  'markdown-viewer':
    box(1, 10, 54, 36, PURPLE, 6) +
    text('M', 20, 37, 25) +
    line('M43 19v16M37 30l6 6 6-6', '#fff', 4),
  'svg-to-png': convert('SVG', PINK, 'PNG', GREEN),
  'svg-viewer':
    line('M8 46C8 20 48 36 48 10', PINK, 5) +
    box(1, 39, 14, 14, INK, 3) +
    box(41, 3, 14, 14, INK, 3),
  'color-contrast-checker':
    shape('M28 3H9a6 6 0 0 0-6 6v38a6 6 0 0 0 6 6h19Z', DARK) +
    shape('M28 3h19a6 6 0 0 1 6 6v38a6 6 0 0 1-6 6H28Z', '#e2e8f0') +
    text('A', 15.5, 37, 25, '#fff') +
    text('A', 40.5, 37, 25, DARK),
  'color-converter':
    shape('M7 4h12v48H7a6 6 0 0 1-6-6V10a6 6 0 0 1 6-6Z', '#ff5a6e') +
    box(19, 4, 18, 48, '#ffc53d') +
    shape('M37 4h12a6 6 0 0 1 6 6v36a6 6 0 0 1-6 6H37Z', '#2ec4a0'),
  'color-palette-generator':
    shape('M28 3a25 25 0 1 0 2 50c5 0 5-5 3-8-2-4 1-8 6-8h5c6 0 9-4 9-10C53 13 42 3 28 3Z', PINK) +
    dot(17, 28, 4.5, '#fff') +
    dot(24, 15, 4.5, SUN) +
    dot(38, 16, 4.5, '#7fe3c8'),
  'css-formatter':
    mono('#', 14, 38, 34, PINK) + line('M30 12h22M35 24h17M35 36h12M30 48h8', INK, 4.5),
  'css-gradient-generator': [PINK, '#dd5f9b', '#e986b4', '#f3aecd', '#fad7e7']
    .map((c, i) => box(2 + i * 10.4, 5, 10.8, 46, c, 0))
    .join(''),
  'css-minifier': mono('#', 24, 44, 50, PINK) + SMALLER,
  'px-to-rem': pair('16px', '1rem', PINK, { size: 13, low: 13.5 }),

  // SQL, XML, YAML
  'sql-formatter': cylinder(TEAL),
  'sql-minifier': cylinder(TEAL) + SMALLER,
  'xml-formatter': tags(TEAL, line('M22 21h12M22 28h12M22 35h8', INK, 3.5)),
  'xml-minifier': move(0, 0, tags(TEAL), 'scale(.9)') + SMALLER,
  'xml-to-json': convert('XML', TEAL, 'JSON', BLUE),
  'xml-validator': move(0, 0, tags(TEAL), 'scale(.9)') + CHECK,
  'xml-viewer':
    line('M8 8v38h12M8 27h12', INK, 3) +
    box(1, 2, 28, 12, TEAL, 4) +
    box(20, 21, 34, 12, PALE[TEAL], 4) +
    box(20, 40, 26, 12, PALE[TEAL], 4),
  'yaml-formatter':
    dot(7, 10, 4, PINK) +
    line('M20 10h30', INK, 5) +
    dot(17, 28, 4, PINK) +
    line('M30 28h20', INK, 5) +
    dot(17, 46, 4, PINK) +
    line('M30 46h14', INK, 5),
  'yaml-to-json': convert('YAML', PINK, 'JSON', BLUE),
  'yaml-validator':
    dot(7, 8, 4, PINK) +
    line('M20 8h28', INK, 5) +
    dot(7, 23, 4, PINK) +
    line('M20 23h18', INK, 5) +
    dot(7, 38, 4, PINK) +
    line('M20 38h6', INK, 5) +
    CHECK,
};

const symbols = Object.entries(PICTURES)
  .sort(([a], [b]) => (a < b ? -1 : 1))
  .map(([slug, inner]) => `<symbol id="${slug}" viewBox="-1.5 -1.5 59 59">${inner}</symbol>`);
writeFileSync(
  'src/icons/tool-pictures.svg',
  `<svg xmlns="http://www.w3.org/2000/svg">\n${symbols.join('\n')}\n</svg>\n`,
);
console.log(`${symbols.length} pictures`);
