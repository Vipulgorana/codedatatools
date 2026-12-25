/** Counts words and packs them into a picture, the most frequent ones largest (ADR-096). */
import type { Diagnostic, Engine } from '../../workspace/contracts';
import { firstLoneSurrogateOffset, utf8ByteLength } from '../../workspace/utf8';
import { textLocation } from '../json-shared/location';
import { el, figure, px, svgText, textWidth, type SvgNode } from '../svg-draw';
import {
  drawTitle,
  EDGE,
  SIZES,
  themeFor,
  type Background,
  type Shape,
} from '../chart-shared/theme';
import { STOP_WORDS } from './stop-words';

export const CLOUD_HARD_BYTES = 5 * 1024 * 1024;

/** Every message this tool can give; its page explains them. */
export const CLOUD_CODES = [
  'CLOUD_NO_WORDS',
  'CLOUD_TEXT_BROKEN',
  'CLOUD_TOO_LARGE',
  'CLOUD_LIST_FOUND',
  'CLOUD_WORDS_LEFT_OUT',
] as const;

export interface CloudOptions {
  /** How many words at most, as text because it comes from a list of choices. */
  most?: string;
  skipCommon?: boolean;
  /** Words the visitor does not want, separated by commas or spaces. */
  leaveOut?: string;
  /** Words taken out one by one in the list. */
  removed?: readonly string[];
  numbers?: boolean;
  direction?: 'flat' | 'some' | 'half';
  palette?: 'mixed' | 'blue' | 'ink';
  background?: Background;
  shape?: Shape;
  title?: string;
  /** Another number gives another arrangement of the same words. */
  seed?: number;
}

export interface CloudWord {
  text: string;
  count: number;
}

export interface CloudResult {
  svg: string;
  tree: SvgNode;
  hits: SvgNode[];
  name: string;
  /** Every word that was counted, most frequent first; at most 500. */
  words: CloudWord[];
  different: number;
  shown: number;
  fromList: boolean;
}

const segmenter = new Intl.Segmenter('und', { granularity: 'word' });
const tidy = (word: string) => word.replaceAll('\u2019', "'").normalize('NFC');

/** `solar panel, 14` on every line: the counts are given, and phrases stay together. */
export function readList(input: string): CloudWord[] | null {
  const lines = input.split(/\r\n?|\n/).filter((l) => l.trim() !== '');
  if (lines.length < 2) return null;
  const found = new Map<string, number>();
  for (const [i, line] of lines.entries()) {
    const m = /^\s*(.+?)\s*[,;\t:]\s*(\d{1,12}(?:\.\d+)?)\s*$/.exec(line);
    if (!m) {
      if (i === 0) continue; // the names of the columns
      return null;
    }
    const text = (m[1] ?? '').replace(/^"(.*)"$/, '$1').replace(/\s+/g, ' ');
    const count = Number(m[2]);
    if (text && count > 0) found.set(text, (found.get(text) ?? 0) + count);
  }
  return found.size > 0 ? sorted(found) : null;
}

const sorted = (found: ReadonlyMap<string, number>): CloudWord[] =>
  Array.from(found, ([text, count]) => ({ text, count })).sort(
    (a, b) => b.count - a.count || (a.text < b.text ? -1 : 1),
  );

export function countWords(
  input: string,
  options: Pick<CloudOptions, 'skipCommon' | 'leaveOut' | 'numbers'>,
): CloudWord[] {
  const unwanted = new Set(
    (options.leaveOut ?? '')
      .split(/[\s,;]+/)
      .filter(Boolean)
      .map((w) => tidy(w).toLowerCase()),
  );
  // By small letters, with the number of times that each spelling occurs.
  const found = new Map<string, Map<string, number>>();
  for (const { segment, isWordLike } of segmenter.segment(input)) {
    if (!isWordLike) continue;
    const word = tidy(segment);
    if (!/\p{L}/u.test(word) && !options.numbers) continue;
    // Single letters are remains of abbreviations, but one Chinese character is a word.
    if (/^[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}]$/u.test(word)) continue;
    const key = word.toLowerCase();
    if (unwanted.has(key) || (options.skipCommon !== false && STOP_WORDS.has(key))) continue;
    let spellings = found.get(key);
    if (!spellings) found.set(key, (spellings = new Map()));
    spellings.set(word, (spellings.get(word) ?? 0) + 1);
  }
  const counts = new Map<string, number>();
  for (const spellings of found.values()) {
    let sum = 0;
    let usual = '';
    let most = 0;
    for (const [spelling, n] of spellings) {
      sum += n;
      if (n > most) [usual, most] = [spelling, n];
    }
    counts.set(usual, sum);
  }
  return sorted(counts);
}

/** A small generator with a fixed start, so that the same text gives the same picture. */
function randomFrom(seed: number): () => number {
  let a = (seed + 1) * 0x9e3779b9;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface Placed extends Box {
  word: CloudWord;
  size: number;
  turned: boolean;
  /** From the top of the box to the line the letters stand on. */
  rise: number;
}

const HIGH = /[^acegmnopqrsuvwxyz.,\-_~+=:;<>·]/;
const LOW = /[gjpqyçşţ,;()[\]{}|/Qµ]|[^\u0020-\u024f]/;

/** Packs the words outward from the middle. Returns null when one has no room. */
function pack(
  words: readonly { word: CloudWord; size: number; turned: boolean }[],
  area: Box,
  random: () => number,
): Placed[] | null {
  const placed: Placed[] = [];
  const cx = area.x + area.w / 2;
  const cy = area.y + area.h / 2;
  const stretch = area.w / area.h;
  for (const { word, size, turned } of words) {
    const long = textWidth(word.text, size, true);
    const rise = size * (HIGH.test(word.text) ? 0.74 : 0.54);
    const high = rise + size * (LOW.test(word.text) ? 0.22 : 0.02);
    const pad = 1.5 + size * 0.05;
    const w = (turned ? high : long) + 2 * pad;
    const h = (turned ? long : high) + 2 * pad;
    const start = random() * Math.PI * 2;
    const way = random() < 0.5 ? -1 : 1;
    let done = false;
    for (let turn = 0; ; turn += 0.12) {
      const r = turn * 2.4;
      if (r > Math.max(area.w, area.h)) break;
      const x = cx + r * Math.cos(start + way * turn) * Math.min(1.5, stretch) - w / 2;
      const y = cy + r * Math.sin(start + way * turn) - h / 2;
      if (x < area.x || y < area.y || x + w > area.x + area.w || y + h > area.y + area.h) continue;
      if (placed.some((p) => x < p.x + p.w && p.x < x + w && y < p.y + p.h && p.y < y + h))
        continue;
      placed.push({ word, size, turned, x, y, w, h, rise: rise + pad });
      done = true;
      break;
    }
    if (!done) return null;
  }
  return placed;
}

const BLUES = ['#0b3a75', '#17529c', '#1f66bf', '#257de0', '#4a91df'];
const BLUES_ON_DARK = ['#d7e8fd', '#aacffa', '#7fb5f5', '#5a9ff0', '#338ced'];

export const engine: Engine<CloudOptions | undefined> = (input, options = {}, ctx) => {
  const diagnostics: Diagnostic[] = [];
  const report = (severity: Diagnostic['severity'], code: string, message: string, offset = 0) =>
    diagnostics.push({ severity, code, message, ...textLocation(input, offset) });
  const inputBytes = utf8ByteLength(input);
  if (inputBytes > CLOUD_HARD_BYTES) {
    report('error', 'CLOUD_TOO_LARGE', 'The text is larger than 5 MB.');
    return { ok: false, diagnostics };
  }
  const lone = firstLoneSurrogateOffset(input);
  if (lone >= 0) {
    report('error', 'CLOUD_TEXT_BROKEN', 'The text contains half of a character pair.', lone);
    return { ok: false, diagnostics };
  }
  ctx.progress(0, 2);
  const list = readList(input);
  const removed = new Set(options.removed ?? []);
  const words = (list ?? countWords(input, options)).filter((w) => !removed.has(w.text));
  if (list)
    report(
      'info',
      'CLOUD_LIST_FOUND',
      'Every line ends in a number, so the numbers set the size and nothing was counted.',
    );
  if (words.length === 0) {
    report(
      'error',
      'CLOUD_NO_WORDS',
      options.skipCommon === false || list
        ? 'There are no words in this text.'
        : 'There are no words left. Turn off Skip common words to use them all.',
    );
    return { ok: false, diagnostics };
  }
  ctx.progress(1, 2);

  const theme = themeFor(options.background ?? 'white');
  const dark = options.background === 'dark';
  const { width, height } = SIZES[options.shape ?? 'wide'];
  const title = drawTitle(options.title ?? '', width, theme);
  const area = {
    x: EDGE / 2,
    y: title.nodes.length > 0 ? title.bottom : EDGE / 2,
    w: width - EDGE,
    h: height - (title.nodes.length > 0 ? title.bottom : EDGE / 2) - EDGE / 2,
  };
  const most = Math.min(250, Math.max(1, Number(options.most ?? '100') || 100));
  const chosen = words.slice(0, most);
  const top = chosen[0]?.count ?? 1;
  const least = chosen.at(-1)?.count ?? 1;
  const seed = options.seed ?? 0;
  const share = options.direction === 'flat' ? 0 : options.direction === 'half' ? 0.5 : 0.25;
  // A few words may be larger than many. The area of a word, not its height, stands for the count.
  const floor = 0.16 + 0.2 * Math.max(0, 1 - chosen.length / 80);
  const relative = (count: number) =>
    top === least ? 0.55 : floor + (1 - floor) * Math.sqrt((count - least) / (top - least));

  let placed: Placed[] = [];
  let kept = chosen;
  let biggest = Math.min(150, area.h * 0.3);
  for (let attempt = 0; attempt < 24 && placed.length === 0; attempt++) {
    const random = randomFrom(seed);
    const sizes = kept.map((word, i) => {
      // Only scripts whose letters stand side by side are read well when turned.
      const turned = random() < share && i > 0 && /^[\u0020-\u052f\u1e00-\u206f]+$/.test(word.text);
      const room = (turned ? area.h : area.w) * 0.94;
      const size = Math.min(
        Math.max(9, biggest * relative(word.count)),
        room / Math.max(0.1, textWidth(word.text, 1, true)),
      );
      return { word, size, turned };
    });
    // Smaller and smaller until everything fits; the last tries give up rare words instead.
    placed = pack(sizes, area, random) ?? [];
    if (placed.length === 0) {
      biggest *= 0.9;
      if (biggest < 30) kept = kept.slice(0, Math.max(1, Math.floor(kept.length * 0.8)));
    }
  }
  if (placed.length < chosen.length)
    report(
      'info',
      'CLOUD_WORDS_LEFT_OUT',
      `Only the ${placed.length} most frequent words have room in the picture.`,
    );

  const colors = randomFrom(seed + 7);
  const colorOf = (index: number, count: number): string => {
    if (options.palette === 'ink') return theme.ink;
    if (options.palette === 'blue') {
      const step = Math.min(4, Math.floor((1 - relative(count)) * 5));
      return (dark ? BLUES_ON_DARK : BLUES)[step] ?? theme.ink;
    }
    // Yellow, pink and light green are too pale for thin letters on white.
    const strong = dark ? theme.colors : [0, 5, 6, 7].map((i) => theme.colors[i] ?? theme.ink);
    return strong[(index + Math.floor(colors() * 3)) % strong.length] ?? theme.ink;
  };
  const nodes: SvgNode[] = [...title.nodes];
  const hits: SvgNode[] = [];
  placed.forEach((p, i) => {
    const pad = 1.5 + p.size * 0.05;
    // Turned words read from the bottom to the top.
    const x = p.turned ? p.x + p.rise : p.x + pad;
    const y = p.turned ? p.y + p.h - pad : p.y + p.rise;
    nodes.push(
      el(
        'text',
        {
          x: px(x),
          y: px(y),
          'font-size': px(p.size),
          'font-weight': 'bold',
          fill: colorOf(i, p.word.count),
          // The words keep to their places when the reader's device has another font.
          textLength: px(textWidth(p.word.text, p.size, true)),
          lengthAdjust: 'spacingAndGlyphs',
          transform: p.turned ? `rotate(-90 ${px(x)} ${px(y)})` : undefined,
        },
        p.word.text,
      ),
    );
    hits.push(
      el(
        'rect',
        { x: px(p.x), y: px(p.y), width: px(p.w), height: px(p.h), fill: 'transparent' },
        el('title', {}, `${p.word.text}: ${p.word.count.toLocaleString('en-US')}`),
      ),
    );
  });
  const name = options.title?.trim() || 'Word cloud';
  const label = `${name}: ${chosen
    .slice(0, 10)
    .map((w) => w.text)
    .join(', ')}`;
  const tree = figure({ width, height }, label, theme.background, nodes);
  const data: CloudResult = {
    svg: svgText(tree),
    tree,
    hits,
    name,
    words: words.slice(0, 500),
    different: words.length,
    shown: placed.length,
    fromList: list !== null,
  };
  ctx.progress(2, 2);
  return {
    ok: true,
    output: words.map((w) => `${w.text}\t${w.count}`).join('\n'),
    diagnostics,
    stats: { inputBytes, outputBytes: utf8ByteLength(data.svg) },
    data,
  };
};
