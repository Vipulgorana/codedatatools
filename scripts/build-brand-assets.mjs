// Writes the logo files. See docs/DESIGN.md §3.7 and ADR-065.
// Symbol and lettering come from design/brand-assets/logo-original.svg. The only change to the
// symbol: every square is 95% of its original size, so the gaps and the two joins stay visible.
//   node scripts/build-brand-assets.mjs            → writes SVGs + src/brand/logo-paths.ts
//   node scripts/build-brand-assets.mjs --png <sharp-module-path>  → also apple-touch-icon.png
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const ORIGINAL = 'design/brand-assets/logo-original.svg';
const MINT = '#05FCC0';
const TILES = { light: '#111827', dark: '#FFFFFF' };
const VIEWBOX = '0 0 32 32';

/** Size of a square compared with the original. */
const SCALE = 0.95;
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

const shrink = ([x, y], [cx, cy]) => [cx + (x - cx) * SCALE, cy + (y - cy) * SCALE];
const nearest = (value, centres) =>
  centres.reduce((best, c) => (Math.abs(c - value) < Math.abs(best - value) ? c : best));

/** Shrinks a single square around its centre. */
function single(path) {
  const points = path.flatMap((s) => s.points);
  const middle = (axis) => {
    const values = points.map((p) => p[axis]);
    return (Math.min(...values) + Math.max(...values)) / 2;
  };
  const centre = [nearest(middle(0), COLUMNS), nearest(middle(1), ROWS)];
  return (point) => shrink(point, centre);
}

/** Shrinks two joined squares around their own centres `a` and `b`; the join stretches between them. */
function pair(a, b) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const length = dx * dx + dy * dy;
  return ([x, y]) => {
    // Position along the line from a (0) to b (1), and beside it.
    const along = ((x - a[0]) * dx + (y - a[1]) * dy) / length;
    const beside = ((y - a[1]) * dx - (x - a[0]) * dy) / length;
    const widen = Math.abs(beside) < 0.35 ? JOIN * Math.max(0, 1 - Math.abs(along - 0.5) / 0.2) : 0;
    const point = [x - beside * dy * widen, y + beside * dx * widen];
    const weight = Math.min(1, Math.max(0, (along - 0.42) / 0.16));
    const [p, q] = [shrink(point, a), shrink(point, b)];
    return [0, 1].map((axis) => p[axis] * (1 - weight) + q[axis] * weight);
  };
}

// The symbol keeps its overall size: the smaller squares are fitted into the 32×32 box again.
const width = COLUMNS[2] - COLUMNS[0] + 2 * HALF.x * SCALE;
const height = ROWS[2] - ROWS[0] + 2 * HALF.y * SCALE;
const fit = 32 / Math.max(width, height);
const place = ([x, y]) => [
  16 + (x - (COLUMNS[0] + COLUMNS[2]) / 2) * fit,
  16 + (y - (ROWS[0] + ROWS[2]) / 2) * fit,
];

const [leftPair, bottomLeft, topLeft, rightPair, bottomRight, topRight, centre] = original
  .slice(1, 8)
  .map(segments);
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
const mark = {
  tiles: [
    ...[topLeft, topRight, bottomLeft, bottomRight].map((path) => draw(path, single(path))),
    draw(rightPair, pair([COLUMNS[1], ROWS[0]], [COLUMNS[2], ROWS[1]])),
    draw(leftPair, pair([COLUMNS[0], ROWS[1]], [COLUMNS[1], ROWS[2]])),
  ],
  center: draw(centre, single(centre)),
};

const svg = (tileFill) => {
  const body = [...mark.tiles.map((d) => [tileFill, d]), [MINT, mark.center]]
    .map(([fill, d]) => `<path fill="${fill}" d="${d}"/>`)
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VIEWBOX}">${body}</svg>\n`;
};

// The inner shapes of letters are white paths in the original; joined into one path with the
// even-odd rule they become holes.
const letters = original
  .slice(8)
  .map((d) => d.replace(/-?\d*\.\d+/g, (n) => String(Number(Number(n).toFixed(1)))))
  .join('');

mkdirSync('public/brand', { recursive: true });
mkdirSync('src/brand', { recursive: true });
writeFileSync('public/brand/logo-symbol-light.svg', svg(TILES.light));
writeFileSync('public/brand/logo-symbol-dark.svg', svg(TILES.dark));
writeFileSync(
  'src/brand/logo-paths.ts',
  `// GENERATED by scripts/build-brand-assets.mjs — do not edit.
export const LOGO_VIEWBOX = '${VIEWBOX}';
/** Outer tiles: four single ones and two joined pairs. */
export const LOGO_TILE_PATHS = [
${mark.tiles.map((d) => `  '${d}',`).join('\n')}
] as const;
/** Mint centre tile. */
export const LOGO_CENTER_PATH =
  '${mark.center}';
/** Lettering from ${ORIGINAL}; fill it with the even-odd rule. */
export const WORDMARK_VIEWBOX = '371 340 1152 114';
export const WORDMARK_PATH =
  '${letters}';
`,
);

const pngFlag = process.argv.indexOf('--png');
if (pngFlag !== -1) {
  const sharp = (await import(pathToFileURL(process.argv[pngFlag + 1]).href)).default;
  // 180×180 opaque PNG (iOS ignores transparency): symbol at 71% on white, centred.
  const inner = await sharp(Buffer.from(svg(TILES.light)), { density: 600 })
    .resize(128, 128)
    .png()
    .toBuffer();
  await sharp({ create: { width: 180, height: 180, channels: 4, background: '#FFFFFF' } })
    .composite([{ input: inner, gravity: 'center' }])
    .png()
    .toFile('public/brand/apple-touch-icon.png');
}
console.log('Brand assets written');
