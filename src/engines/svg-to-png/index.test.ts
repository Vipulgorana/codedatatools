import { describe, expect, it } from 'vitest';
import { engine, pngSize, pngSizeProblem, SVG_TO_PNG_CODES, type SvgInfo } from './index';

const run = (input: string) => engine(input, undefined, { progress: () => undefined });

describe('svg-to-png engine', () => {
  it('returns a drawing with its own size and leaves out notes about the code', () => {
    const result = run('<svg width="24" height="12"><rect width="9" height="9"/></svg>');
    expect(result).toMatchObject({ ok: true, diagnostics: [] });
    const { drawable } = result.data as SvgInfo;
    expect(drawable).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(drawable).toContain('width="24" height="12" viewBox="0 0 24 12"');
  });

  it('refuses a file that would draw too many elements', () => {
    let body = '<g id="a0"><path/></g>';
    for (let i = 1; i < 8; i++)
      body += `<g id="a${i}">${`<use href="#a${i - 1}"/>`.repeat(10)}</g>`;
    const result = run(`<svg viewBox="0 0 1 1">${body}</svg>`);
    expect(result.ok).toBe(false);
    expect(result.diagnostics).toMatchObject([
      { code: 'SVG_TOO_COMPLEX_TO_DRAW', severity: 'error' },
    ]);
  });

  it('lists every code it returns', () => {
    for (const input of ['', '<p/>', '<svg', '<svg><use xlink:href="a.svg#b"/></svg>'])
      for (const d of run(input).diagnostics) expect(SVG_TO_PNG_CODES).toContain(d.code);
  });
});

describe('PNG size', () => {
  const svg = { width: 160, height: 100 };
  it('keeps the proportions', () => {
    expect(pngSize(svg, { scale: 2 })).toEqual({ width: 320, height: 200 });
    expect(pngSize(svg, { width: 1000 })).toEqual({ width: 1000, height: 625 });
    expect(pngSize(svg, { height: 33 })).toEqual({ width: 53, height: 33 });
    expect(pngSize({ width: 1000, height: 1 }, { width: 10 })).toEqual({ width: 10, height: 1 });
    expect(pngSize({ width: 24.4, height: 12.6 }, { scale: 1 })).toEqual({ width: 24, height: 13 });
  });

  it('explains sizes that a browser cannot make', () => {
    expect(pngSizeProblem({ width: 4096, height: 4096 })).toBeNull();
    expect(pngSizeProblem({ width: 8192, height: 2048 })).toBeNull();
    expect(pngSizeProblem({ width: 8193, height: 1 })).toContain('8,192');
    expect(pngSizeProblem({ width: 4097, height: 4096 })).toContain('16,777,216');
    for (const width of [0, -5, 1.5, Number.NaN, Infinity])
      expect(pngSizeProblem({ width, height: 5 })).toContain('whole number');
  });
});
