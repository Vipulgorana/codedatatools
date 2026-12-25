import { describe, expect, it } from 'vitest';
import { engine } from './index';

const ctx = { progress: () => undefined };
const out = (input: string) => engine(input, undefined as never, ctx).output ?? '';
const code = (input: string) => engine(input, undefined as never, ctx).diagnostics[0]?.code;

describe('aspect ratio', () => {
  it('reduces and scales', () => {
    expect(out('1920x1080 width 1280')).toContain('New size: 1280 × 720');
    expect(out('1366x768')).toContain('Close to: 16:9');
    expect(code('0x10')).toBe('RATIO_INVALID_SIZE');
  });
});
