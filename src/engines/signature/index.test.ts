import { describe, expect, it } from 'vitest';
import { engine } from './index';

const ctx = { progress: () => undefined };

describe('signature size', () => {
  it('turns pixels into millimetres', () => {
    expect(engine('size=600x300', undefined, ctx).output).toBe(
      '600 × 300 px, 51 × 25 mm at 300 DPI',
    );
    expect(engine('', undefined, ctx).diagnostics[0]?.code).toBe('SIGNATURE_NO_SIZE');
  });
});
