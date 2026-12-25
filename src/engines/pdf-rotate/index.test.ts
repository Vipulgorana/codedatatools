import { describe, expect, it } from 'vitest';
import { engine, planRotation, ROTATE_CODES, type Which } from './index';

const run = (input: string) => engine(input, undefined, { progress: () => undefined });
const SHAPES = [
  { width: 210, height: 297 },
  { width: 297, height: 210 },
  { width: 100, height: 100 },
  { width: 420, height: 297 },
];
const pages = (which: Which, typed = '') => {
  const plan = planRotation(SHAPES, which, typed);
  return plan.ok ? plan.pages : plan.message;
};

describe('pdf-rotate', () => {
  it('chooses pages by number and by shape', () => {
    expect(pages('all')).toEqual([1, 2, 3, 4]);
    expect(pages('odd')).toEqual([1, 3]);
    expect(pages('even')).toEqual([2, 4]);
    expect(pages('landscape')).toEqual([2, 4]);
    expect(pages('portrait')).toEqual([1]);
    expect(pages('list', '4, 1-2, 2')).toEqual([1, 2, 4]);
  });

  it('asks for pages that exist', () => {
    expect(pages('list')).toMatch(/^Type the pages/);
    expect(pages('list', '5')).toMatch(/no page 5/);
  });

  it('answers for the examples of the page and documents every code', () => {
    expect(run('sheets=tall tall wide tall wide\nwhich=landscape\nturn=90').output).toBe(
      'Turned: page 3, 5\nDirection: Right (90°)',
    );
    expect(run('sheets=tall\nwhich=even').output).toMatch(/^Turned: no page/);
    expect(run('sheets=tall\nwhich=list\npages=2').diagnostics[0]?.code).toBe(ROTATE_CODES[0]);
  });
});
