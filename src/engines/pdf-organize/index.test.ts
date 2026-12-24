import { describe, expect, it } from 'vitest';
import { engine, moveItems, ORGANIZE_CODES, stepItems, turned } from './index';

const list = [...'abcdef'];
const move = (chosen: string, before: number) => moveItems(list, new Set(chosen), before).join('');
const step = (chosen: string, by: -1 | 1) => stepItems(list, new Set(chosen), by).join('');

const run = (input: string) => engine(input, undefined, { progress: () => undefined });

describe('pdf-organize', () => {
  it('moves entries together and keeps their order', () => {
    expect(move('f', 0)).toBe('fabcde');
    expect(move('eb', 3)).toBe('acbedf');
    expect(move('ab', 6)).toBe('cdefab');
    expect(move('cd', 3)).toBe('abcdef');
    expect(move('', 2)).toBe('abcdef');
  });

  it('steps by one place and stops at the ends', () => {
    expect(step('c', -1)).toBe('acbdef');
    expect(step('c', 1)).toBe('abdcef');
    expect(step('ab', -1)).toBe('abcdef');
    expect(step('ac', -1)).toBe('acbdef');
    expect(step('bc', 1)).toBe('adbcef');
    expect(step('df', 1)).toBe('abcedf');
  });

  it('never loses an entry', () => {
    for (let mask = 0; mask < 64; mask++) {
      const chosen = new Set(list.filter((_, i) => mask & (1 << i)));
      for (let at = 0; at <= 6; at++) expect(moveItems(list, chosen, at).toSorted()).toEqual(list);
      for (const by of [-1, 1] as const)
        expect(stepItems(list, chosen, by).toSorted()).toEqual(list);
    }
  });

  it('keeps rotations between 0 and 270', () => {
    expect([turned(0, -90), turned(270, 90), turned(180, 270)]).toEqual([270, 0, 90]);
  });

  it('answers for the examples of the page and documents every code', () => {
    expect(run('pages=4\nmove=4 to 1\nrotate=2 by 90\ndelete=3')).toMatchObject({
      ok: true,
      output: '1. Old page 4\n2. Old page 1\n3. Old page 2, turned 90°',
    });
    const codes = ['pages=3\ndelete=4', 'pages=3\ndelete=1-3'].map((input) => {
      const result = run(input);
      return result.diagnostics[0]?.code;
    });
    expect(codes).toEqual([...ORGANIZE_CODES]);
  });
});
