import type { Engine } from '../../workspace/contracts';
import { answer, plural, problem, readSettings } from '../settings-shared';

export const VIDEO_GIF_CODES = ['VIDEOGIF_BAD_RANGE', 'VIDEOGIF_TOO_LARGE'] as const;
/** More pixels than this, over all frames, would take most phones too long. */
export const MAX_GIF_PIXELS = 40_000_000;

export interface GifPlan {
  /** Where to take each frame, in seconds. */
  times: number[];
  width: number;
  height: number;
  delay: number;
}

export function planFrames(o: {
  start: number;
  end: number;
  fps: number;
  width: number;
  videoWidth: number;
  videoHeight: number;
  duration: number;
}): GifPlan | 'range' | 'large' {
  const end = Math.min(o.end, o.duration);
  if (!(o.start >= 0 && end > o.start && o.fps > 0)) return 'range';
  const count = Math.max(1, Math.round((end - o.start) * o.fps));
  const width = Math.min(Math.max(16, Math.round(o.width) || o.videoWidth), o.videoWidth);
  const height = Math.max(1, Math.round((o.videoHeight * width) / o.videoWidth));
  if (count * width * height > MAX_GIF_PIXELS) return 'large';
  return {
    times: Array.from({ length: count }, (_, i) => o.start + i / o.fps),
    width,
    height,
    delay: 1000 / o.fps,
  };
}

/** `start=0`, `end=3`, `fps=10`: a video of 1280 × 720 made 480 px wide. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const plan = planFrames({
    start: Number(o['start'] ?? 0),
    end: Number(o['end']),
    fps: Number(o['fps'] ?? 10),
    width: Number(o['width'] ?? 480),
    videoWidth: 1280,
    videoHeight: 720,
    duration: Number.POSITIVE_INFINITY,
  });
  if (plan === 'range') return problem('VIDEOGIF_BAD_RANGE', 'The end must come after the start.');
  if (plan === 'large')
    return problem('VIDEOGIF_TOO_LARGE', 'Choose a shorter part, a smaller width or fewer frames.');
  return answer(`${plural(plan.times.length, 'frame')} of ${plan.width} × ${plan.height} px`);
};
