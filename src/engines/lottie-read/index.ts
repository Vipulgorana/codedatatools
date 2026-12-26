/**
 * Reads a Lottie animation and makes it safe to play (ADR-106): what would load a file from another
 * address, take over a name on the page or make the browser hang is taken out or refused.
 */
import { isLottieFile, type LottieFile } from '../../lib/lottie';
import type { Diagnostic, Engine, EngineResult } from '../../workspace/contracts';

export const LOTTIE_CODES = [
  'LOTTIE_EMPTY',
  'LOTTIE_ZIPPED',
  'LOTTIE_TOO_LARGE',
  'LOTTIE_BAD_JSON',
  'LOTTIE_NOT_ANIMATION',
  'LOTTIE_BAD_SIZE',
  'LOTTIE_TOO_COMPLEX',
  'LOTTIE_MISSING_IMAGES',
  'LOTTIE_NOT_PLAYED',
  'LOTTIE_DEVICE_FONTS',
] as const;
type Code = (typeof LOTTIE_CODES)[number];

export const MAX_BYTES = 10 * 1024 * 1024;
/** Layers to draw, counting a composition each time it is used. */
const MAX_LAYERS = 20_000;
const MAX_NESTING = 100;
const MAX_COPIES = 1_000;
const MAX_SIDE = 20_000;
/** Drawn in place of a picture that is not in the file. */
const NO_PICTURE = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
const CAMERA = 13;
const SOUND = 6;
const TEXT = 5;
const DATA_LAYER = 15;
const DATA_FILE = 3;

export interface LottieInfo {
  name: string;
  width: number;
  height: number;
  frameRate: number;
  /** Whole frames. */
  frames: number;
  seconds: number;
  layers: number;
  /** A cleaned copy for the player, which changes it while it plays. */
  animation: LottieFile;
}

type Item = Record<string, unknown>;
const isItem = (value: unknown): value is Item => typeof value === 'object' && value !== null;
const items = (value: unknown): Item[] => (Array.isArray(value) ? value.filter(isItem) : []);

const number = (n: number, digits = 2) =>
  n.toLocaleString('en-US', { maximumFractionDigits: digits });
const count = (n: number, one: string, many = `${one}s`) => `${number(n)} ${n === 1 ? one : many}`;

/** How many layers are drawn, or null when it is too many or a composition contains itself. */
function countLayers(file: LottieFile): number | null {
  const compositions = new Map(
    items(file.assets).flatMap((a) =>
      Array.isArray(a['layers']) ? [[a['id'], items(a['layers'])] as const] : [],
    ),
  );
  const known = new Map<unknown, number>();
  const total = (layers: Item[], open: readonly unknown[]): number => {
    if (open.length > MAX_NESTING) return Infinity;
    let sum = layers.length;
    for (const { refId } of layers) {
      const inner = compositions.get(refId);
      if (!inner) continue;
      if (open.includes(refId)) return Infinity;
      const size = known.get(refId) ?? total(inner, [...open, refId]);
      known.set(refId, size);
      sum += size;
    }
    return sum;
  };
  const sum = total(items(file.layers), []);
  return sum > MAX_LAYERS ? null : sum;
}

/** The largest number of copies that a repeater makes at any time. */
function copies(repeater: Item): number {
  const value = isItem(repeater['c']) ? repeater['c']['k'] : 0;
  const all = Array.isArray(value)
    ? value.flatMap((k: unknown) => (isItem(k) ? [k['s'], k['e']].flat() : [k]))
    : [value];
  return Math.max(0, ...all.filter((n) => typeof n === 'number'));
}

/** Changes the parsed file in place. */
function clean(file: LottieFile) {
  const left = new Set<string>();
  let isTooComplex = false;
  let missingImages = 0;

  const open: unknown[] = [file];
  while (open.length > 0) {
    const item = open.pop();
    if (!isItem(item)) continue;
    if (!Array.isArray(item)) {
      // The player turns these two into an ID and a class on this page.
      if (typeof item['ln'] === 'string') delete item['ln'];
      if (typeof item['cl'] === 'string') delete item['cl'];
      if (typeof item['x'] === 'string' && 'k' in item) left.add('expressions');
      if (item['ty'] === 'rp' && copies(item) > MAX_COPIES) isTooComplex = true;
    }
    for (const value of Object.values(item)) if (isItem(value)) open.push(value);
  }

  const unplayed = (layers: unknown) =>
    items(layers).filter(({ ty }) => {
      if (ty === CAMERA) left.add('3D cameras');
      if (ty === SOUND) left.add('sound');
      if (ty === DATA_LAYER) left.add('data files');
      return ty !== CAMERA && ty !== SOUND && ty !== DATA_LAYER;
    });
  file.layers = unplayed(file.layers);

  // The player would request both of these from this site.
  delete file['segments'];
  const assets = items(file.assets).filter((a) => a['t'] !== DATA_FILE);
  file.assets = assets;
  for (const asset of assets) {
    if (Array.isArray(asset['layers'])) asset['layers'] = unplayed(asset['layers']);
    else if (typeof asset['p'] === 'string') {
      const isInside = /^data:image\//i.test(asset['p']);
      const isPicture = 'w' in asset || 'h' in asset;
      if (!isInside && isPicture) missingImages += 1;
      if (!isInside) asset['p'] = NO_PICTURE;
      asset['u'] = '';
      asset['e'] = 1;
    }
  }

  const fonts = isItem(file['fonts']) ? items(file['fonts']['list']) : [];
  for (const font of fonts) {
    delete font['fPath'];
    delete font['fClass'];
    font['fOrigin'] = 'n';
    font['origin'] = 0;
  }
  const allLayers = [file.layers, ...assets.map((a) => a['layers'])].flatMap(items);
  const usesDeviceFonts =
    items(file['chars']).length === 0 && allLayers.some(({ ty }) => ty === TEXT);
  return { left: [...left], isTooComplex, missingImages, usesDeviceFonts };
}

function list(words: readonly string[]): string {
  return words.length < 2
    ? words.join('')
    : `${words.slice(0, -1).join(', ')} and ${words.at(-1) ?? ''}`;
}

export function describeLottie(info: LottieInfo): [term: string, value: string][] {
  return [
    ...(info.name ? [['Name', info.name] as [string, string]] : []),
    ['Size', `${number(info.width)} × ${number(info.height)} px`],
    ['Length', `${count(info.seconds, 'second')} (${count(info.frames, 'frame')})`],
    ['Frame rate', `${number(info.frameRate)} per second`],
    ['Layers', number(info.layers)],
  ];
}

const note = (severity: Diagnostic['severity'], code: Code, message: string): Diagnostic => ({
  severity,
  code,
  message,
  line: 1,
  column: 1,
  offset: 0,
});

export const engine: Engine = (input): EngineResult => {
  const fail = (code: Code, message: string): EngineResult => ({
    ok: false,
    diagnostics: [note('error', code, message)],
  });
  const text = input.replace(/^\uFEFF/, '');
  if (text.trim() === '') return fail('LOTTIE_EMPTY', 'There is nothing in this file.');
  if (text.startsWith('PK\u0003\u0004'))
    return fail(
      'LOTTIE_ZIPPED',
      'This is a packed .lottie file. Download the animation as Lottie JSON and open that file.',
    );
  if (text.length > MAX_BYTES)
    return fail('LOTTIE_TOO_LARGE', 'The animation is larger than 10 MiB.');

  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    return fail(
      'LOTTIE_BAD_JSON',
      'This is not valid JSON. The file may be cut off, or it may be another kind of file.',
    );
  }
  if (!isLottieFile(file))
    return fail(
      'LOTTIE_NOT_ANIMATION',
      'This JSON holds data, not an animation. A Lottie file has a size, a frame rate and layers.',
    );

  const { w: width, h: height, fr: frameRate } = file;
  const length = file.op - file.ip;
  const isInRange = (n: number, max: number) => n > 0 && n <= max;
  if (
    !isInRange(width, MAX_SIDE) ||
    !isInRange(height, MAX_SIDE) ||
    !isInRange(frameRate, 1_000) ||
    !isInRange(length, 1_000_000)
  )
    return fail(
      'LOTTIE_BAD_SIZE',
      'The size, frame rate or length in this file is zero or far too large, so it cannot play.',
    );

  const layers = countLayers(file);
  const { left, isTooComplex, missingImages, usesDeviceFonts } = clean(file);
  if (layers === null || isTooComplex)
    return fail(
      'LOTTIE_TOO_COMPLEX',
      'This animation has too many layers or copies for a browser, or a part that contains itself.',
    );

  const info: LottieInfo = {
    name: typeof file.nm === 'string' ? file.nm.trim().slice(0, 200) : '',
    width,
    height,
    frameRate,
    frames: Math.max(1, Math.floor(length)),
    seconds: length / frameRate,
    layers: file.layers.length,
    animation: file,
  };
  const diagnostics: Diagnostic[] = [];
  if (missingImages > 0)
    diagnostics.push(
      note(
        'warning',
        'LOTTIE_MISSING_IMAGES',
        `${count(missingImages, 'picture is', 'pictures are')} missing, because the file only names ${missingImages === 1 ? 'it' : 'them'}. Export the animation with its images included.`,
      ),
    );
  if (left.length > 0)
    diagnostics.push(
      note(
        'warning',
        'LOTTIE_NOT_PLAYED',
        `This animation uses ${list(left)}, which this viewer leaves out. It may look different in your app.`,
      ),
    );
  if (usesDeviceFonts)
    diagnostics.push(
      note(
        'info',
        'LOTTIE_DEVICE_FONTS',
        'The letters are not in the file, so its text is drawn with fonts from your device.',
      ),
    );
  const output = describeLottie(info)
    .map(([term, value]) => `${term}: ${value}`)
    .join('\n');
  return { ok: true, output, data: info, diagnostics };
};
