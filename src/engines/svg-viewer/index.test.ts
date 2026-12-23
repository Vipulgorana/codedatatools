import { describe, expect, it } from 'vitest';
import { engine, SVG_VIEWER_CODES, type SvgInfo } from './index';

const run = (input: string) => engine(input, undefined, { progress: () => undefined });

describe('svg-viewer engine', () => {
  it('returns the code unchanged and describes the drawing', () => {
    const input =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 4"><title> A\n b </title><g><path/><path/></g></svg>\n';
    const result = run(input);
    expect(result).toMatchObject({ ok: true, output: input, diagnostics: [] });
    const info = result.data as SvgInfo;
    expect(info).toMatchObject({ width: 8, height: 4, title: 'A b', elementCount: 5 });
    expect(info.elements[0]).toEqual(['path', 2]);
  });

  it('lists every code it returns', () => {
    for (const input of ['', '<p/>', '<svg', '<svg><use xlink:href="a.svg#b"/></svg>'])
      for (const d of run(input).diagnostics) expect(SVG_VIEWER_CODES).toContain(d.code);
  });
});
