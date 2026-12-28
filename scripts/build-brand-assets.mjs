// Writes the logo files. See docs/DESIGN.md §3.7 and ADR-065.
// Symbol and lettering come from design/brand-assets/logo-original.svg. The only change to the
// symbol: every square is 95% of its original size (85% in the tab icon), so the gaps and the two
// joins stay visible.
//   node scripts/build-brand-assets.mjs            → writes SVGs + src/brand/logo-paths.ts
//   node scripts/build-brand-assets.mjs --png <sharp-module-path>  → also the PNG and ICO files
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const ORIGINAL = 'design/brand-assets/logo-original.svg';
const MINT = '#05FCC0';
const TILES = { light: '#111827', dark: '#FFFFFF' };
const VIEWBOX = '0 0 32 32';

/** Size of a square compared with the original, in the logo and in the tab icon. */
const LOGO_SCALE = 0.95;
const TAB_SCALE = 0.85;
/** How much thicker the joins are than in the original, at their middle. */
const JOIN = 0.35;

// Path 0 is the white background, 1–7 the symbol, the rest letters.
const original = [
  ...readFileSync(ORIGINAL, 'utf8').matchAll(/<path fill="[^"]+" d="([^"]+)"\/>/g),
].map((m) => m[1]);

// Centres of the three columns and rows of squares, and half a square, in the original's units.
const COLUMNS = [50.5, 157.65, 264.55];
const ROWS = [274.5, 384.4, 494.5];
const HALF = { x: 50.8, y: 51.5 };

/** Path data as segments of absolute points; H and V become L. */
function segments(d) {
  let current = [0, 0];
  return [...d.matchAll(/([MLHVCZ])([^MLHVCZ]*)/g)].flatMap(([, command, args]) => {
    if (command === 'Z') return [{ command, points: [] }];
    const n = args.trim().split(/[ ,]+/).map(Number);
    if (command === 'H') n.push(current[1]);
    if (command === 'V') n.unshift(current[0]);
    const points = Array.from({ length: n.length / 2 }, (_, i) => [n[2 * i], n[2 * i + 1]]);
    current = points.at(-1);
    return [{ command: command === 'H' || command === 'V' ? 'L' : command, points }];
  });
}

const shrink = ([x, y], [cx, cy], scale) => [cx + (x - cx) * scale, cy + (y - cy) * scale];
const nearest = (value, centres) =>
  centres.reduce((best, c) => (Math.abs(c - value) < Math.abs(best - value) ? c : best));

/** Shrinks a single square around its centre. */
function single(path, scale) {
  const points = path.flatMap((s) => s.points);
  const middle = (axis) => {
    const values = points.map((p) => p[axis]);
    return (Math.min(...values) + Math.max(...values)) / 2;
  };
  const centre = [nearest(middle(0), COLUMNS), nearest(middle(1), ROWS)];
  return (point) => shrink(point, centre, scale);
}

/** Shrinks two joined squares around their own centres `a` and `b`; the join stretches between them. */
function pair(a, b, scale) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const length = dx * dx + dy * dy;
  return ([x, y]) => {
    // Position along the line from a (0) to b (1), and beside it.
    const along = ((x - a[0]) * dx + (y - a[1]) * dy) / length;
    const beside = ((y - a[1]) * dx - (x - a[0]) * dy) / length;
    const widen = Math.abs(beside) < 0.35 ? JOIN * Math.max(0, 1 - Math.abs(along - 0.5) / 0.2) : 0;
    const point = [x - beside * dy * widen, y + beside * dx * widen];
    const weight = Math.min(1, Math.max(0, (along - 0.42) / 0.16));
    const [p, q] = [shrink(point, a, scale), shrink(point, b, scale)];
    return [0, 1].map((axis) => p[axis] * (1 - weight) + q[axis] * weight);
  };
}

const [leftPair, bottomLeft, topLeft, rightPair, bottomRight, topRight, centre] = original
  .slice(1, 8)
  .map(segments);

/** Middle of the symbol, in the original's units. */
const MIDDLE = [(COLUMNS[0] + COLUMNS[2]) / 2, (ROWS[0] + ROWS[2]) / 2];

/** The symbol with squares at `scale` of their size; `place` maps the original's units to the box. */
function symbol(scale, place) {
  const draw = (path, move) =>
    path
      .map(
        ({ command, points }) =>
          command +
          points
            .map((p) =>
              place(move(p))
                .map((n) => Number(n.toFixed(2)))
                .join(' '),
            )
            .join(' '),
      )
      .join('')
      .replaceAll(' -', '-');
  return {
    tiles: [
      ...[topLeft, topRight, bottomLeft, bottomRight].map((path) =>
        draw(path, single(path, scale)),
      ),
      draw(rightPair, pair([COLUMNS[1], ROWS[0]], [COLUMNS[2], ROWS[1]], scale)),
      draw(leftPair, pair([COLUMNS[0], ROWS[1]], [COLUMNS[1], ROWS[2]], scale)),
    ],
    center: draw(centre, single(centre, scale)),
  };
}

// The logo keeps its overall size: the smaller squares are fitted into the 32×32 box again.
const width = COLUMNS[2] - COLUMNS[0] + 2 * HALF.x * LOGO_SCALE;
const height = ROWS[2] - ROWS[0] + 2 * HALF.y * LOGO_SCALE;
const fit = 32 / Math.max(width, height);
const logo = symbol(LOGO_SCALE, ([x, y]) => [
  16 + (x - MIDDLE[0]) * fit,
  16 + (y - MIDDLE[1]) * fit,
]);

// A browser tab shows 16 pixels, that is 2 units of the box each. With squares at 85% and one every
// 5 pixels, a square is 4 pixels and a gap 1, all on whole pixels. Chrome draws an SVG icon at 32
// pixels and halves it, so the same drawing serves ordinary and sharp screens.
const STEP = 10;
const tabIcon = symbol(TAB_SCALE, ([x, y]) => [
  16 + ((x - MIDDLE[0]) * 2 * STEP) / (COLUMNS[2] - COLUMNS[0]),
  16 + ((y - MIDDLE[1]) * 2 * STEP) / (ROWS[2] - ROWS[0]),
]);

const svg = (mark, tileFill) => {
  const body = [...mark.tiles.map((d) => [tileFill, d]), [MINT, mark.center]]
    .map(([fill, d]) => `<path fill="${fill}" d="${d}"/>`)
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VIEWBOX}">${body}</svg>\n`;
};

// The inner shapes of letters are white paths in the original; joined into one path with the
// even-odd rule they become holes.
// The original writes the name as one word. The site writes three (ADR-115), so "Data" moves right
// by one word space and "Tools" by two. A letter's word is told by where it starts in the original.
const WORD_SPACE = 26;
const WORD_STARTS = [780, 1140];
const spaced = (d) => {
  const path = segments(d);
  const left = Math.min(...path.flatMap((s) => s.points.map(([x]) => x)));
  const move = WORD_SPACE * WORD_STARTS.filter((start) => left >= start).length;
  return path
    .map(
      ({ command, points }) =>
        command + points.map(([x, y]) => [x + move, y].map((n) => Number(n.toFixed(1)))).join(' '),
    )
    .join('')
    .replaceAll(',', ' ')
    .replaceAll(' -', '-');
};
const letters = original.slice(8).map(spaced).join('');

mkdirSync('public/brand', { recursive: true });
mkdirSync('src/brand', { recursive: true });
writeFileSync('public/brand/tab-icon-light.svg', svg(tabIcon, TILES.light));
writeFileSync('public/brand/tab-icon-dark.svg', svg(tabIcon, TILES.dark));
writeFileSync(
  'src/brand/logo-paths.ts',
  `// GENERATED by scripts/build-brand-assets.mjs — do not edit.
export const LOGO_VIEWBOX = '${VIEWBOX}';
/** Outer tiles: four single ones and two joined pairs. */
export const LOGO_TILE_PATHS = [
${logo.tiles.map((d) => `  '${d}',`).join('\n')}
] as const;
/** Mint centre tile. */
export const LOGO_CENTER_PATH =
  '${logo.center}';
/** Lettering from ${ORIGINAL}; fill it with the even-odd rule. */
export const WORDMARK_VIEWBOX = '371 340 ${1152 + 2 * WORD_SPACE} 114';
export const WORDMARK_PATH =
  '${letters}';
`,
);

/** An ICO file that holds one PNG per size. */
function ico(sizes, images) {
  const head = Buffer.alloc(6 + 16 * sizes.length);
  head.writeUInt16LE(1, 2); // an icon, not a pointer
  head.writeUInt16LE(sizes.length, 4);
  let offset = head.length;
  images.forEach((image, i) => {
    const at = 6 + 16 * i;
    head.writeUInt8(sizes[i], at);
    head.writeUInt8(sizes[i], at + 1);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(image.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += image.length;
  });
  return Buffer.concat([head, ...images]);
}

const pngFlag = process.argv.indexOf('--png');
if (pngFlag !== -1) {
  const sharp = (await import(pathToFileURL(process.argv[pngFlag + 1]).href)).default;
  const onWhite = async (drawing, inner, size) => {
    const input = await sharp(Buffer.from(svg(drawing, TILES.light)), { density: 600 })
      .resize(inner, inner)
      .png()
      .toBuffer();
    return sharp({ create: { width: size, height: size, channels: 4, background: '#FFFFFF' } })
      .composite([{ input, gravity: 'center' }])
      .png()
      .toBuffer();
  };
  // 180×180 opaque PNG (iOS ignores transparency): symbol at 71% on white, centred.
  writeFileSync('public/brand/apple-touch-icon.png', await onWhite(logo, 128, 180));
  // Icons of the installed site (public/site.webmanifest). Android cuts a circle out of the
  // maskable one, so its symbol is smaller.
  for (const [file, inner, size] of [
    ['app-icon-192', 136, 192],
    ['app-icon-512', 364, 512],
    ['app-icon-maskable', 288, 512],
  ])
    writeFileSync(`public/brand/${file}.png`, await onWhite(logo, inner, size));
  // The tab icon for search engines, which do not read SVG and show one icon on light and dark
  // pages (ADR-088). Every size is a multiple of 16, so the squares stay on whole pixels.
  writeFileSync('public/brand/search-icon.png', await onWhite(tabIcon, 192, 192));
  const sizes = [16, 32, 48];
  const images = await Promise.all(sizes.map((size) => onWhite(tabIcon, size, size)));
  writeFileSync('public/favicon.ico', ico(sizes, images));
}
console.log('Brand assets written');
