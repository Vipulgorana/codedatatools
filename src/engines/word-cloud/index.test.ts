import { describe, expect, it } from 'vitest';
import type { SvgNode } from '../svg-draw';
import { countWords, engine, readList, type CloudOptions, type CloudResult } from './index';

const run = (input: string, options?: CloudOptions) => {
  const r = engine(input, options, { progress: () => undefined });
  if (r instanceof Promise) throw new Error('unexpected promise');
  return { ...r, codes: r.diagnostics.map((d) => d.code), cloud: r.data as CloudResult };
};
const long = Array.from({ length: 400 }, (_, i) =>
  `word${'abcdefghij'[i % 10] ?? ''}${'xyz'[i % 3] ?? ''}${'klmnopqrstuvw'[i % 13] ?? ''} `.repeat(
    1 + (400 - i) / 20,
  ),
).join('');

describe('word-cloud', () => {
  it('counts words without common ones and keeps the usual spelling', () => {
    expect(
      countWords("The café in Berlin. BERLIN is Berlin's city, don’t forget the café!", {}),
    ).toEqual([
      { text: 'Berlin', count: 2 },
      { text: 'café', count: 2 },
      { text: "Berlin's", count: 1 },
      { text: 'city', count: 1 },
      { text: 'forget', count: 1 },
    ]);
    expect(countWords('the the 2025', { skipCommon: false }).map((w) => w.text)).toEqual(['the']);
    expect(countWords('sun 2025 moon', { numbers: true, leaveOut: 'Moon, stars' })).toHaveLength(2);
  });
  it('takes a list with counts as it is', () => {
    expect(readList('term;count\nheat pump; 21\n"wind, sea"; 9\n')).toEqual([
      { text: 'heat pump', count: 21 },
      { text: 'wind, sea', count: 9 },
    ]);
    expect(readList('In 2024, 12 of us met.\nIt rained.')).toBeNull();
    expect(run('a b,3\nc d,2').codes).toEqual(['CLOUD_LIST_FOUND']);
    expect(run('a b,3\nc d,2', { removed: ['a b'] }).cloud.words).toHaveLength(1);
  });
  it('places words without overlap, inside the picture', () => {
    for (const options of [
      {},
      { direction: 'half', shape: 'square', most: '250', title: 'T' },
    ] as const) {
      const { cloud } = run(long, options);
      const boxes = cloud.hits.map(({ attrs }: SvgNode) => ({
        x: Number(attrs.x),
        y: Number(attrs.y),
        r: Number(attrs.x) + Number(attrs.width),
        b: Number(attrs.y) + Number(attrs.height),
      }));
      expect(boxes.length).toBe(cloud.shown);
      expect(boxes.length).toBeGreaterThan(80);
      boxes.forEach((p, i) => {
        expect(
          p.x >= 0 &&
            p.y >= 0 &&
            p.r <= Number(cloud.tree.attrs.width) &&
            p.b <= Number(cloud.tree.attrs.height),
        ).toBe(true);
        for (const q of boxes.slice(i + 1))
          expect(p.x < q.r - 0.02 && q.x < p.r - 0.02 && p.y < q.b - 0.02 && q.y < p.b - 0.02).toBe(
            false,
          );
      });
    }
  });
  it('gives the same picture for the same text, and another one on request', () => {
    expect(run(long).cloud.svg).toBe(run(long).cloud.svg);
    expect(run(long, { seed: 1 }).cloud.svg).not.toBe(run(long).cloud.svg);
  });
  it('fits very long words and says when words are left out', () => {
    expect(
      run('Donaudampfschifffahrtselektrizitätenhauptbetriebswerkbauunterbeamtengesellschaft ship')
        .cloud.shown,
    ).toBe(2);
    const wide = Array.from(
      { length: 250 },
      (_, i) =>
        `extraordinarilylongexpression${String.fromCharCode(97 + (i % 26), 97 + Math.floor(i / 26))}`,
    );
    expect(run(wide.join(' '), { most: '250' }).codes).toEqual(['CLOUD_WORDS_LEFT_OUT']);
  });
  it('writes words as text', () => {
    expect(run('<b>x</b>,5\n"&lt;",2').cloud.svg).toContain('&lt;b&gt;x&lt;/b&gt;');
  });
  it('explains empty results', () => {
    expect(run('the and of').codes).toEqual(['CLOUD_NO_WORDS']);
    expect(run('ok \ud800').codes).toEqual(['CLOUD_TEXT_BROKEN']);
    expect(run('x'.repeat(5 * 1024 * 1024 + 1)).codes).toEqual(['CLOUD_TOO_LARGE']);
  });
});
