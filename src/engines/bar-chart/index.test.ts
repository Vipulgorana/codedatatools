import { expect, it } from 'vitest';
import type { ChartResult } from '../chart-shared';
import { engine } from './index';

const ctx = { progress: () => undefined };
const draw = (input: string) => engine(input, undefined, ctx) as { ok: boolean; data: ChartResult };

it('starts with values on the bars', () => {
  const { ok, data } = draw('k,n\nx,17\ny,23');
  expect(ok).toBe(true);
  expect(data.type).toBe('bar');
  expect(data.svg).toContain('>17<');
});
