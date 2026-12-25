import { describe, expect, it } from 'vitest';
import { engine, planFrames } from './index';

const ctx = { progress: () => undefined };

describe('video to gif', () => {
  it('plans frames and size', () => {
    expect(engine('start=1\nend=3\nfps=10', undefined, ctx).output).toBe(
      '20 frames of 480 × 270 px',
    );
    const plan = planFrames({
      start: 0,
      end: 9,
      fps: 2,
      width: 900,
      videoWidth: 320,
      videoHeight: 240,
      duration: 1,
    });
    expect(plan).toMatchObject({ width: 320, height: 240, times: [0, 0.5] });
  });
  it('refuses bad or huge ranges', () => {
    expect(engine('start=3\nend=1', undefined, ctx).diagnostics[0]?.code).toBe(
      'VIDEOGIF_BAD_RANGE',
    );
    expect(engine('end=600\nfps=30\nwidth=1280', undefined, ctx).diagnostics[0]?.code).toBe(
      'VIDEOGIF_TOO_LARGE',
    );
  });
});
