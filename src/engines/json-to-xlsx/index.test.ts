import { describe, expect, it } from 'vitest';
import { engine } from './index';

const ctx = { progress: () => undefined };

import { engine as back } from '../xlsx-to-csv';

describe('JSON to Excel', () => {
  it('keeps texts as texts and makes columns of nested objects', () => {
    const result = engine('[{"id":"00712","n":5,"a":{"city":"Leeds"}}]', undefined, ctx);
    const bytes = (result.data as { bytes: Uint8Array }).bytes;
    expect(back('', { binaryBytes: bytes }, ctx).output?.trim()).toBe('id,n,a.city\n00712,5,Leeds');
  });
  it('passes JSON errors on', () => {
    expect(engine('[', undefined, ctx).ok).toBe(false);
  });
});
