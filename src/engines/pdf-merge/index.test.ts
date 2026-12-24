import { describe, expect, it } from 'vitest';
import { MERGE_CODES, engine, planMerge } from './index';

const run = (input: string) => engine(input, undefined, { progress: () => undefined });

describe('pdf-merge', () => {
  it('puts the chosen pages of each file in order', () => {
    expect(
      planMerge([
        { name: 'a', count: 2, pages: '' },
        { name: 'b', count: 9, pages: '4, 1-2' },
      ]),
    ).toEqual({
      ok: true,
      picks: [
        { source: 0, page: 0 },
        { source: 0, page: 1 },
        { source: 1, page: 3 },
        { source: 1, page: 0 },
        { source: 1, page: 1 },
      ],
      starts: [1, 3],
    });
  });

  it('names the file whose pages are wrong', () => {
    expect(
      planMerge([
        { name: 'a', count: 2, pages: '' },
        { name: 'b', count: 1, pages: '2' },
      ]),
    ).toEqual({ ok: false, part: 1, message: 'There is no page 2. The PDF has 1 page.' });
  });

  it('answers for the examples of the page and documents every code', () => {
    expect(run('a.pdf=2\nb.pdf=6 pages 1, 3-4')).toMatchObject({
      ok: true,
      output: 'Page 1-2: a.pdf, page 1-2\nPage 3-5: b.pdf, page 1, 3-4\nTotal: 5 pages',
    });
    const codes = ['', 'a.pdf=1 pages 3'].map((input) => {
      const result = run(input);
      return result.diagnostics[0]?.code;
    });
    expect(codes).toEqual([...MERGE_CODES]);
  });
});
