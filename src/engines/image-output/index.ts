/** What the image tools can write, and the rules they share for sizes and file names (ADR-062). */
import type { ImageFormat } from '../image-shared';

export type OutputFormat = 'png' | 'jpeg' | 'webp';

export const OUTPUTS: Record<OutputFormat, { label: string; mime: string; extension: string }> = {
  png: { label: 'PNG', mime: 'image/png', extension: 'png' },
  jpeg: { label: 'JPEG', mime: 'image/jpeg', extension: 'jpg' },
  webp: { label: 'WebP', mime: 'image/webp', extension: 'webp' },
};

/** Chosen values. Some browsers stop earlier; the page tests that before it writes a file. */
export const MAX_OUTPUT_PIXELS = 50_000_000;
export const MAX_OUTPUT_SIDE = 16_384;
export const MAX_IMAGE_FILES = 30;

/** Formats that a camera or editor saves without loss stay without loss. */
export function defaultOutput(input: ImageFormat, canWriteWebp: boolean): OutputFormat {
  if (input === 'jpeg') return 'jpeg';
  if (input === 'webp' || input === 'avif') return canWriteWebp ? 'webp' : 'png';
  return 'png';
}

/** "photo.old.png" and "-small" with JPEG give "photo.old-small.jpg". */
export function outputName(source: string, format: OutputFormat, suffix = ''): string {
  const base = source.replace(/\.[^./\\]{1,5}$/, '') || 'image';
  return `${base}${suffix}.${OUTPUTS[format].extension}`;
}

/** The same names with " (2)", " (3)" where one would repeat, ignoring case as Windows does. */
export function uniqueNames(names: readonly string[]): string[] {
  const used = new Set<string>();
  return names.map((name) => {
    const dot = name.lastIndexOf('.');
    const [base, extension] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ''];
    let unique = name;
    for (let n = 2; used.has(unique.toLowerCase()); n++) unique = `${base} (${n})${extension}`;
    used.add(unique.toLowerCase());
    return unique;
  });
}

/** Decimal units, as upload forms and most file managers count: 1 KB is 1,000 bytes. */
export function formatFileSize(bytes: number): string {
  if (bytes < 1000) return `${bytes} bytes`;
  if (bytes < 999_500) return `${Math.round(bytes / 1000)} KB`;
  return `${(bytes / 1e6).toFixed(1)} MB`;
}

/** For example "72% smaller"; whole percent, never "100% smaller". */
export function describeChange(before: number, after: number): string {
  if (before <= 0 || before === after) return 'same size';
  const share = Math.abs(1 - after / before) * 100;
  const percent = after < before ? Math.min(99, Math.round(share)) : Math.round(share);
  if (percent === 0) return 'about the same size';
  return `${percent.toLocaleString('en-US')}% ${after < before ? 'smaller' : 'larger'}`;
}
