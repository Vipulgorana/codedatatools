/** Sizes offered for a saved frame. */
export const FRAME_SCALES = [1, 2, 4] as const;
const MAX_FRAME_SIDE = 8_000;

export function frameSize(width: number, height: number, scale: number) {
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** Leaves out sizes that phones cannot draw. The first one is always there, made smaller if needed. */
export function frameScales(width: number, height: number): number[] {
  const largest = MAX_FRAME_SIDE / Math.max(width, height);
  const fitting = FRAME_SCALES.filter((scale) => scale <= largest);
  return fitting.length > 0 ? fitting : [largest];
}
