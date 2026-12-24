import { describe, expect, it } from 'vitest';
import { engine, MAX_PARTS, partName, planSplit, SPLIT_CODES, type SplitMode } from './index';

const plan = (mode: SplitMode, pages = '', every = 1, count = 7) => {
  const result = planSplit(count, mode, { pages, every });
  return result.ok ? result.parts : result.message;
};

const run = (input: string) => engine(input, undefined, { progress: () => undefined });

describe('pdf-split', () => {
  it('splits in four ways', () => {
    expect(plan('extract', '2-3, 7')).toEqual([[2, 3, 7]]);
    expect(plan('ranges', '1 - 2; 2-4 7')).toEqual([[1, 2], [2, 3, 4], [7]]);
    expect(plan('every', '', 3)).toEqual([[1, 2, 3], [4, 5, 6], [7]]);
    expect(plan('every', '', 0)).toHaveLength(7);
    expect(plan('single', '', 5, 3)).toEqual([[1], [2], [3]]);
  });

  it('puts every page into one part when it cuts', () => {
    for (let every = 1; every < 9; every++)
      expect((plan('every', '', every) as number[][]).flat()).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('explains what is missing or too much', () => {
    expect(plan('extract')).toMatch(/^Type the pages/);
    expect(plan('ranges', '1-3, 9')).toMatch(/no page 9/);
    expect(plan('single', '', 1, MAX_PARTS + 1)).toMatch(/501 files/);
    expect(plan('single', '', 1, MAX_PARTS)).toHaveLength(MAX_PARTS);
  });

  it('names files so that they sort by page', () => {
    expect(partName('scan', [3], 120)).toBe('scan-page-003.pdf');
    expect(partName('scan', [1, 2, 3], 12)).toBe('scan-pages-01-03.pdf');
    expect(partName('scan', [1, 3], 9)).toBe('scan-selected-pages.pdf');
  });

  it('answers for the examples of the page and documents every code', () => {
    expect(run('file=scan\npages=12\nsplit=ranges\nranges=1-4, 5-12')).toMatchObject({
      ok: true,
      output: 'scan-pages-01-04.pdf: page 1-4\nscan-pages-05-12.pdf: page 5-12\n2 files',
    });
    const codes = ['pages=3\nranges=4', 'pages=3\nsplit=toString'].map((input) => {
      const result = run(input);
      return result.diagnostics[0]?.code;
    });
    expect(codes).toEqual([...SPLIT_CODES]);
  });
});
