/**
 * Reads one CSS color and writes it as HEX, RGB, HSL and OKLCH. Calculations use sRGB values from
 * 0 to 1 that are rounded only when they are written.
 * OKLab matrices: Björn Ottosson, https://bottosson.github.io/posts/oklab/ (public domain).
 */
import type { Engine, EngineResult } from '../../workspace/contracts';
import { parseDocConfigInput } from '../random-shared';
import { COLOR_NAMES } from './names';

export const COLOR_CODES = [
  'COLOR_EMPTY_INPUT',
  'COLOR_INVALID_HEX',
  'COLOR_INVALID_VALUE',
  'COLOR_UNKNOWN_NAME',
  'COLOR_UNSUPPORTED',
  'INPUT_TOO_LARGE',
] as const;
type ColorCode = (typeof COLOR_CODES)[number];

export const MAX_COLOR_CHARS = 200;

type Triple = [number, number, number];
export interface Color {
  /** sRGB from 0 to 1. */
  rgb: Triple;
  alpha: number;
  /** The color was outside sRGB and its chroma was lowered to fit. */
  mapped: boolean;
}

export interface ColorOptions {
  background?: string;
  /** 'commas' (default) or 'spaces'. OKLCH has spaces in both. */
  syntax?: string;
}

export interface ColorRow {
  id: string;
  label: string;
  value: string;
}

export interface ColorData {
  rows: ColorRow[];
  notes: string[];
  /** For the preview and the color fields. */
  hex: string;
  backgroundHex: string;
}

type Problem = { code: ColorCode; message: string };

const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));
const fixed = (n: number, places: number) => {
  const text = String(Number(n.toFixed(places)));
  return text === '-0' ? '0' : text;
};

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const fromLinear = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

function rgbToOklab([red, green, blue]: Triple): Triple {
  const [r, g, b] = [toLinear(red), toLinear(green), toLinear(blue)];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** Linear values; outside 0 to 1 when sRGB cannot show the color. */
function oklabToLinear([lightness, a, b]: Triple): Triple {
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

const inGamut = (rgb: Triple) => rgb.every((c) => c >= -0.0005 && c <= 1.0005);

/** Keeps lightness and hue, and lowers the chroma until sRGB can show the color. */
function oklabToRgb([lightness, a, b]: Triple): { rgb: Triple; mapped: boolean } {
  // Black and white have no chroma, so nothing is searched there.
  if (lightness <= 0 || lightness >= 1) {
    const end = lightness <= 0 ? 0 : 1;
    return { rgb: [end, end, end], mapped: Math.hypot(a, b) > 0.0001 };
  }
  const at = (scale: number) => oklabToLinear([lightness, a * scale, b * scale]);
  let linear = at(1);
  const mapped = !inGamut(linear);
  if (mapped) {
    let low = 0;
    let high = 1;
    for (let i = 0; i < 24; i++) {
      const middle = (low + high) / 2;
      if (inGamut(at(middle))) low = middle;
      else high = middle;
    }
    linear = at(low);
  }
  return { rgb: linear.map((c) => clamp(fromLinear(clamp(c)))) as Triple, mapped };
}

const polar = (chroma: number, hue: number): [number, number] => [
  chroma * Math.cos((hue * Math.PI) / 180),
  chroma * Math.sin((hue * Math.PI) / 180),
];

function hslToRgb(hue: number, saturation: number, lightness: number): Triple {
  const channel = (n: number) => {
    const k = (n + hue / 30) % 12;
    const amount = saturation * Math.min(lightness, 1 - lightness);
    return lightness - amount * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [channel(0), channel(8), channel(4)];
}

function rgbToHsl([r, g, b]: Triple): Triple {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lightness = (max + min) / 2;
  const range = max - min;
  if (range < 1e-9) return [0, 0, lightness];
  const saturation = range / (1 - Math.abs(2 * lightness - 1));
  const sector =
    max === r ? ((g - b) / range + 6) % 6 : max === g ? (b - r) / range + 2 : (r - g) / range + 4;
  return [sector * 60, saturation, lightness];
}

const NUMBER = '[+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?';
const VALUE = new RegExp(`^(${NUMBER})(%|deg|grad|rad|turn)?$`, 'i');
const DEGREES: Record<string, number> = { deg: 1, grad: 0.9, rad: 180 / Math.PI, turn: 360 };

/** What 100% means for each part of a function, and `null` for a hue. */
const FUNCTIONS: Record<string, readonly [string, string, string, (number | null)[]]> = {
  rgb: ['red', 'green', 'blue', [255, 255, 255]],
  hsl: ['hue', 'saturation', 'lightness', [null, 100, 100]],
  hwb: ['hue', 'whiteness', 'blackness', [null, 100, 100]],
  oklab: ['lightness', 'a', 'b', [1, 0.4, 0.4]],
  oklch: ['lightness', 'chroma', 'hue', [1, 0.4, null]],
};
const UNSUPPORTED = /^(?:lab|lch|color|color-mix|cmyk|device-cmyk|hsv|hsb|var|light-dark)$/;

function parseHex(digits: string): Color | Problem {
  if (!/^[\da-f]*$/i.test(digits) || ![3, 4, 6, 8].includes(digits.length))
    return {
      code: 'COLOR_INVALID_HEX',
      message:
        'A HEX color has 3, 4, 6 or 8 digits after the #, and each digit is 0 to 9 or A to F.',
    };
  const full = digits.length < 5 ? digits.replace(/./g, '$&$&') : digits;
  const parts = [0, 2, 4, 6].map((i) => Number.parseInt(full.slice(i, i + 2) || 'ff', 16) / 255);
  return { rgb: parts.slice(0, 3) as Triple, alpha: parts[3] ?? 1, mapped: false };
}

function parseFunction(rawName: string, body: string): Color | Problem {
  const name = rawName.replace(/^(rgb|hsl)a$/, '$1');
  const spec = FUNCTIONS[name];
  if (!spec)
    return {
      code: 'COLOR_UNSUPPORTED',
      message: UNSUPPORTED.test(name)
        ? `${name}() is not supported. Enter HEX, rgb(), hsl(), hwb(), oklab(), oklch() or a color name.`
        : `${name}() is not a color function.`,
    };
  const invalid = (message: string): Problem => ({ code: 'COLOR_INVALID_VALUE', message });

  const commas = body.includes(',');
  if (commas && name !== 'rgb' && name !== 'hsl')
    return invalid(`${name}() takes spaces between its values, not commas.`);
  const slash = body.split('/');
  const parts = (commas ? body.split(',') : (slash[0] ?? '').trim().split(/\s+/)).map((p) =>
    p.trim(),
  );
  if (slash.length === 2 && !commas) parts.push((slash[1] ?? '').trim());
  else if (slash.length > 1)
    return invalid('Write the alpha value once: after a / with spaces, or after a comma.');
  else if (!commas && parts.length === 4)
    return invalid('With spaces, the alpha value needs a / in front, as in rgb(0 0 0 / 50%).');
  if (parts.length < 3 || parts.length > 4 || parts.includes(''))
    return invalid(`${name}() needs three values: ${spec.slice(0, 3).join(', ')}.`);

  const numbers: number[] = [];
  for (const [i, part] of parts.entries()) {
    const label = i === 3 ? 'alpha' : String(spec[i]);
    const full = i === 3 ? 1 : (spec[3][i] ?? null);
    if (/^none$/i.test(part) && !commas) {
      numbers.push(0);
      continue;
    }
    const match = VALUE.exec(part);
    const unit = match?.[2]?.toLowerCase() ?? '';
    if (!match || (full === null ? unit === '%' : unit !== '' && unit !== '%'))
      return invalid(`"${part.slice(0, 40)}" is not a valid ${label} value.`);
    const value = Number(match[1]);
    if (!Number.isFinite(value)) return invalid(`The ${label} value is too large.`);
    numbers.push(
      full === null ? value * (DEGREES[unit] ?? 1) : unit === '%' ? (value / 100) * full : value,
    );
  }
  const [x = 0, y = 0, z = 0, a = 1] = numbers;
  const alpha = clamp(a);
  const turn = (hue: number) => ((hue % 360) + 360) % 360;
  const plain = (rgb: Triple): Color => ({ rgb, alpha, mapped: false });
  switch (name) {
    case 'rgb':
      return plain([clamp(x / 255), clamp(y / 255), clamp(z / 255)]);
    case 'hsl':
      return plain(hslToRgb(turn(x), clamp(y / 100), clamp(z / 100)));
    case 'hwb': {
      const white = clamp(y / 100);
      const black = clamp(z / 100);
      const sum = white + black;
      if (sum >= 1) return plain([white / sum, white / sum, white / sum]);
      return plain(hslToRgb(turn(x), 1, 0.5).map((c) => c * (1 - sum) + white) as Triple);
    }
    case 'oklab':
      return { ...oklabToRgb([clamp(x), y, z]), alpha };
    default:
      return { ...oklabToRgb([clamp(x), ...polar(Math.max(0, y), z)]), alpha };
  }
}

export function parseColor(raw: string): Color | Problem {
  if (raw.length > MAX_COLOR_CHARS)
    return {
      code: 'INPUT_TOO_LARGE',
      message: `Enter one color, with at most ${MAX_COLOR_CHARS} characters.`,
    };
  // A copied declaration such as "color: #0f766e;" is accepted too.
  const text = raw
    .trim()
    .replace(/^[-\w]+\s*:\s*/, '')
    .replace(/\s*;$/, '')
    .toLowerCase();
  if (!text) return { code: 'COLOR_EMPTY_INPUT', message: 'Enter a color.' };
  if (text.startsWith('#')) return parseHex(text.slice(1));
  const call = /^([a-z-]+)\(([^()]*)\)$/.exec(text);
  if (call) return parseFunction(call[1] ?? '', call[2] ?? '');
  if (/^[a-z-]+\(/.test(text))
    return UNSUPPORTED.test(text.slice(0, text.indexOf('(')))
      ? parseFunction(text.slice(0, text.indexOf('(')), '')
      : {
          code: 'COLOR_INVALID_VALUE',
          message: 'The color needs one closing bracket, at its end.',
        };
  if (text === 'transparent') return { rgb: [0, 0, 0], alpha: 0, mapped: false };
  const named = Object.hasOwn(COLOR_NAMES, text) ? COLOR_NAMES[text] : undefined;
  if (named) return parseHex(named);
  if (/^[\da-f]+$/.test(text) && [3, 4, 6, 8].includes(text.length)) return parseHex(text);
  return {
    code: 'COLOR_UNKNOWN_NAME',
    message: `"${text.slice(0, 40)}" is not a CSS color name or a color in another supported format.`,
  };
}

const bytes = (rgb: Triple) => rgb.map((c) => Math.round(clamp(c) * 255)) as Triple;
const hexOf = (rgb: Triple) =>
  bytes(rgb)
    .map((c) => c.toString(16).padStart(2, '0'))
    .join('');

/** Two digits where they give back the same byte, else three (CSS Color 4, "Serializing alpha"). */
function alphaText(alpha: number): string {
  const byte = Math.round(alpha * 255);
  const short = Number(alpha.toFixed(2));
  return fixed(Math.round(short * 255) === byte ? short : alpha, 3);
}

export function formatColor({ rgb, alpha }: Color, syntax = 'commas'): ColorRow[] {
  const opaque = Math.round(alpha * 255) === 255;
  const a = alphaText(alpha);
  const [hue, saturation, lightness] = rgbToHsl(rgb);
  const call = (name: string, parts: string[]) =>
    syntax === 'spaces'
      ? `${name}(${parts.join(' ')}${opaque ? '' : ` / ${a}`})`
      : `${name}${opaque ? '' : 'a'}(${[...parts, ...(opaque ? [] : [a])].join(', ')})`;
  const [l, x, y] = rgbToOklab(rgb);
  const chroma = Math.hypot(x, y);
  const gray = chroma < 0.0001;
  const okHue = gray ? 0 : ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  return [
    {
      id: 'hex',
      label: 'HEX',
      value: `#${hexOf(rgb)}${
        opaque
          ? ''
          : Math.round(alpha * 255)
              .toString(16)
              .padStart(2, '0')
      }`,
    },
    { id: 'rgb', label: 'RGB', value: call('rgb', bytes(rgb).map(String)) },
    {
      id: 'hsl',
      label: 'HSL',
      value: call('hsl', [
        fixed(hue, 1) === '360' ? '0' : fixed(hue, 1),
        `${fixed(saturation * 100, 1)}%`,
        `${fixed(lightness * 100, 1)}%`,
      ]),
    },
    {
      id: 'oklch',
      label: 'OKLCH',
      value: `oklch(${fixed(l * 100, 2)}% ${gray ? '0' : fixed(chroma, 4)} ${fixed(okHue, 2)}${
        opaque ? '' : ` / ${a}`
      })`,
    },
  ];
}

/** Colors as they look on top of an opaque one. */
const over = (top: Color, bottom: Triple): Triple =>
  top.rgb.map((c, i) => c * top.alpha + (bottom[i] ?? 0) * (1 - top.alpha)) as Triple;

const luminance = (rgb: Triple) => {
  const [r, g, b] = bytes(rgb).map((c) => toLinear(c / 255)) as Triple;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** WCAG 2 contrast ratio, from 1 to 21. */
export function contrastRatio(a: Triple, b: Triple): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

export function contrastVerdict(ratio: number): string {
  if (ratio >= 7) return 'AAA for all text';
  if (ratio >= 4.5) return 'AA for all text, AAA for large text';
  if (ratio >= 3) return 'AA for large text only';
  return 'Too low for text';
}

const NAME_BY_HEX = new Map(Object.entries(COLOR_NAMES).map(([name, hex]) => [hex, name]));

export function convertColor(input: string, options: ColorOptions = {}): EngineResult {
  const failure = ({ code, message }: Problem, prefix = ''): EngineResult => ({
    ok: false,
    diagnostics: [
      { severity: 'error', code, message: prefix + message, line: 1, column: 1, offset: 0 },
    ],
  });
  const color = parseColor(input);
  if ('code' in color) return failure(color);
  const background = parseColor(options.background?.trim() || '#ffffff');
  if ('code' in background) return failure(background, 'Background: ');

  const notes: string[] = [];
  if (color.mapped)
    notes.push(
      'This color is outside sRGB. The results are the closest color with less chroma, at the same lightness and hue.',
    );
  const rows = formatColor(color, options.syntax);
  const name = color.alpha === 1 ? NAME_BY_HEX.get(hexOf(color.rgb)) : undefined;
  if (name) rows.push({ id: 'name', label: 'CSS name', value: name });

  const canvas = over(background, [1, 1, 1]);
  const ratio = contrastRatio(over(color, canvas), canvas);
  if (background.alpha < 1)
    notes.push('The background is partly transparent, so white is assumed behind it.');
  rows.push(
    {
      id: 'contrast',
      label: 'Contrast ratio',
      // Never rounded up, so 4.499 does not look like a pass.
      value: `${(Math.floor(ratio * 100 + 1e-9) / 100).toFixed(2)}:1`,
    },
    { id: 'wcag', label: 'WCAG 2 level', value: contrastVerdict(ratio) },
  );
  const data: ColorData = {
    rows,
    notes,
    hex: rows[0]?.value ?? '',
    backgroundHex: `#${hexOf(canvas)}`,
  };
  return {
    ok: true,
    output: rows.map((row) => `${row.label}: ${row.value}`).join('\n'),
    data,
    diagnostics: [],
  };
}

export const engine: Engine<ColorOptions | undefined> = (input, options) => {
  if (!options && input.startsWith('value=')) {
    const { value = '', background, syntax } = parseDocConfigInput(input);
    return convertColor(value, { ...(background && { background }), ...(syntax && { syntax }) });
  }
  return convertColor(input, options);
};
