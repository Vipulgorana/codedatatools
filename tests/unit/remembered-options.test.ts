import { beforeEach, describe, expect, it, vi } from 'vitest';
import { recallOptions, rememberOptions } from '../../src/workspace/remembered-options';

const SPECS = [
  { id: 'indent', type: 'select', default: '2', choices: [{ value: '2' }, { value: '4' }] },
  { id: 'sort', type: 'checkbox', default: false },
  { id: 'count', type: 'number', default: 5, min: 1, max: 10 },
  { id: 'fields', type: 'text', default: '' },
] as const;

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  });
});

describe('remembered options', () => {
  it('keeps only choices that differ from the default, and never text', () => {
    rememberOptions('t', SPECS, { indent: '4', sort: false, count: 5, fields: 'secret' });
    expect(store.get('cdt:opts:t')).toBe('{"indent":"4"}');
    expect(recallOptions('t', SPECS)).toEqual({ indent: '4', sort: false, count: 5, fields: '' });
    rememberOptions('t', SPECS, { indent: '2', sort: false, count: 5, fields: 'secret' });
    expect(store.size).toBe(0);
  });

  it('falls back to the default for values that are not valid, and for damaged entries', () => {
    const defaults = { indent: '2', sort: false, count: 5, fields: '' };
    store.set('cdt:opts:t', '{"indent":"9","sort":"yes","count":11,"fields":"x","__proto__":{}}');
    expect(recallOptions('t', SPECS)).toEqual(defaults);
    for (const damaged of ['{', 'null', '3', '[]']) {
      store.set('cdt:opts:t', damaged);
      expect(recallOptions('t', SPECS)).toEqual(defaults);
    }
  });

  it('does nothing without a tool ID or without storage', () => {
    rememberOptions(undefined, SPECS, { indent: '4' });
    expect(store.size).toBe(0);
    vi.stubGlobal('localStorage', undefined);
    rememberOptions('t', SPECS, { indent: '4' });
    expect(recallOptions('t', SPECS)['indent']).toBe('2');
  });
});
