import { describe, expect, it } from 'vitest';
import { engine, planSheet } from './index';

const ctx = { progress: () => undefined };

describe('passport photo', () => {
  it('knows pixels and copies per print', () => {
    expect(engine('size=35x45', undefined, ctx).output).toBe(
      '413 × 531 px at 300 DPI, 8 on a 6 × 4 inch print',
    );
    expect(planSheet('51x51').places).toHaveLength(2);
  });
  it('refuses other sizes', () => {
    expect(engine('size=1x1', undefined, ctx).diagnostics[0]?.code).toBe('PHOTO_UNKNOWN_SIZE');
  });
});
