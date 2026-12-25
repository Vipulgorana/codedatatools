import { expect, it } from 'vitest';
import type { ChartResult } from '../chart-shared';
import { engine } from './index';

const ctx = { progress: () => undefined };
const draw = (input: string) => engine(input, undefined, ctx) as { ok: boolean; data: ChartResult };

it('starts with a line', () => {
  const { ok, data } = draw('d,n\n2025-01-01,1\n2025-01-02,2');
  expect(ok).toBe(true);
  expect(data.type).toBe('line');
  expect(data.svg).toContain('stroke-width="2"');
});
