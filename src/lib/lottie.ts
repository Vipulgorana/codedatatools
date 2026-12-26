/** Tells an animation in the Lottie format from other JSON, without a DOM. */

export interface LottieFile {
  w: number;
  h: number;
  /** Frames per second. */
  fr: number;
  /** First frame. */
  ip: number;
  /** The frame after the last one. */
  op: number;
  nm?: unknown;
  layers: unknown[];
  assets?: unknown;
  [key: string]: unknown;
}

const NUMBERS = ['w', 'h', 'fr', 'ip', 'op'] as const;

/** Every animation has a canvas size, a frame rate, a first and last frame, and layers. */
export function isLottieFile(value: unknown): value is LottieFile {
  if (typeof value !== 'object' || value === null) return false;
  const file = value as Record<string, unknown>;
  return Array.isArray(file['layers']) && NUMBERS.every((key) => typeof file[key] === 'number');
}

/** Looks for the names first, so that other JSON is not read a second time. */
export function isLottieText(text: string): boolean {
  if (!/^\uFEFF?\s*\{/.test(text)) return false;
  if (!['layers', ...NUMBERS].every((key) => text.includes(`"${key}"`))) return false;
  try {
    return isLottieFile(JSON.parse(text.replace(/^\uFEFF/, '')));
  } catch {
    return false;
  }
}
