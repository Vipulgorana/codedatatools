import { describe, expect, it } from 'vitest';
import { engine, type ContrastData } from './index';

const ctx = { progress: () => undefined };

const code = (input: string) => engine(input, undefined, ctx).diagnostics[0]?.code;

const data = (input: string) => engine(input, undefined, ctx).data as ContrastData;

describe('color contrast', () => {
  it('knows the two ends and never rounds up', () => {
    expect(data('#000000 on #ffffff').ratioText).toBe('21');
    expect(data('#ffffff on #ffffff').ratioText).toBe('1');
    expect(data('#777777 on #ffffff').levels[0]?.pass).toBe(false);
  });
  it('suggests colors that pass', () => {
    const [fix] = data('#777777 on #ffffff').fixes;
    expect(data(`${fix?.hex} on #ffffff`).ratio).toBeGreaterThanOrEqual(4.5);
  });
  it('names the color it cannot read', () => {
    expect(code('nope on #fff')).toBe('CONTRAST_TEXT_COLOR');
    expect(code('#000 on nope')).toBe('CONTRAST_BACKGROUND_COLOR');
    expect(code('rgb(0 0 0 / 50%) on #fff')).toBe('CONTRAST_TRANSPARENT');
  });
});
