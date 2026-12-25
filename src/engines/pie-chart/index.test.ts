import { expect, it } from 'vitest';
import type { ChartResult } from '../chart-shared';
import { engine } from './index';

const ctx = { progress: () => undefined };
const draw = (input: string) => engine(input, undefined, ctx) as { ok: boolean; data: ChartResult };

it('starts with a pie, largest slice first', () => {
  const { ok, data } = draw('k,n\nx,1\ny,3');
  expect(ok).toBe(true);
  expect(data.type).toBe('pie');
  expect(data.colored.map((c) => c.name)).toEqual(['y', 'x']);
});
