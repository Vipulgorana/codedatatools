import { describe, expect, it } from 'vitest';
import { engine, pickType, planVideo } from '.';

const info = { width: 1920, height: 1080, duration: 60, size: 60_000_000 };
const ctx = { progress: () => undefined };

describe('video edit', () => {
  it('keeps the picture when only the sound goes', () => {
    expect(planVideo('mute', info, {})).toMatchObject({ width: 1920, height: 1080, audioBits: 0 });
  });

  it('cuts inside the video', () => {
    expect(planVideo('trim', info, { start: '0:10', end: '9:00' })).toMatchObject({
      from: 10,
      to: 60,
    });
    expect(planVideo('trim', info, { start: '0:20', end: '0:10' })).toHaveProperty('code');
    expect(planVideo('trim', info, { start: '2:00', end: '3:00' })).toHaveProperty('code');
  });

  it('scales down with even sides and never up', () => {
    expect(planVideo('resize', info, { width: '854' })).toMatchObject({ width: 854, height: 480 });
    expect(
      planVideo('resize', { ...info, width: 640, height: 360 }, { width: '1280' }),
    ).toMatchObject({ width: 640, height: 360 });
  });

  it('plans a bit rate that fits the wanted size', () => {
    const plan = planVideo('compress', info, { target: 10 });
    if ('code' in plan) throw new Error(plan.message);
    expect(((plan.videoBits + plan.audioBits) * 60) / 8).toBeLessThanOrEqual(10_000_000);
    expect(plan.width).toBe(854);
    expect(planVideo('compress', info, { target: 90 })).toHaveProperty('code');
    expect(planVideo('compress', info, { target: 0.1 })).toHaveProperty('code');
  });

  it('prefers MP4 and falls back to WebM', () => {
    expect(pickType(() => true)?.extension).toBe('mp4');
    expect(pickType((t) => t.startsWith('video/webm'))?.extension).toBe('webm');
    expect(pickType(() => false)).toBeNull();
  });

  it('answers the examples', () => {
    expect(
      engine('mode=mute\nvideo=1280x720\nlength=0:30\nmegabytes=12', undefined, ctx),
    ).toMatchObject({ ok: true });
  });
});
