import { describe, expect, it } from 'vitest';
import { lengthInPixels, MAX_DRAWN_ELEMENTS, parseViewBox, readSvg, SVG_NS } from './index';

const NS = `xmlns="${SVG_NS}"`;
function read(input: string) {
  const r = readSvg(input);
  if (!r.ok) throw new Error(JSON.stringify(r.diagnostics));
  return { ...r, codes: r.diagnostics.map((d) => d.code) };
}
function fails(input: string) {
  const r = readSvg(input);
  if (r.ok) throw new Error('expected an error');
  return r.diagnostics.find((d) => d.severity === 'error');
}

describe('size', () => {
  // Factors from CSS Values and Units 4 §6.2: 1in = 96px = 2.54cm = 72pt = 6pc.
  it.each([
    ['24', 24],
    [' 24px ', 24],
    ['72pt', 96],
    ['6pc', 96],
    ['1in', 96],
    ['2.54cm', 96],
    ['25.4mm', 96],
    ['101.6q', 96],
    ['1e2', 100],
    ['.5', 0.5],
  ])('reads %s', (text, px) => expect(lengthInPixels(text)).toBeCloseTo(px, 6));
  it.each(['100%', '2em', '0', '-4', 'auto', '', '1e999', undefined])(
    'has no size for %s',
    (text) => expect(lengthInPixels(text)).toBeNull(),
  );

  it('reads view boxes with commas and spaces and rejects others', () => {
    expect(parseViewBox(' 0,0 , 24 24 ')).toEqual([0, 0, 24, 24]);
    expect(parseViewBox('-1.5 -.5 1e1 +2')).toEqual([-1.5, -0.5, 10, 2]);
    for (const bad of ['', '0 0 24', '0 0 24 0', '0 0 -1 5', '0 0 a b', '0 0 24 24 1', '0,,0 1 1'])
      expect(parseViewBox(bad), bad).toBeNull();
  });

  it.each([
    [`width="40" height="30" viewBox="0 0 4 3"`, 40, 30, 'attributes', []],
    [`viewBox="0 0 160 100"`, 160, 100, 'viewBox', []],
    [`width="320" viewBox="0 0 160 100"`, 320, 200, 'viewBox', []],
    [`height="50" viewBox="0 0 160 100"`, 80, 50, 'viewBox', []],
    [`width="100%" height="100%" viewBox="0 0 160 100"`, 160, 100, 'viewBox', []],
    [`width="24" height="24"`, 24, 24, 'attributes', ['SVG_NO_VIEWBOX']],
    [``, 300, 150, 'default', ['SVG_NO_SIZE']],
    [`width="24"`, 24, 150, 'default', ['SVG_NO_SIZE']],
    [`width="24" height="24" viewBox="0 0 0 0"`, 24, 24, 'attributes', ['SVG_INVALID_VIEWBOX']],
  ])('%s', (attributes, width, height, sizeFrom, codes) => {
    const r = read(`<svg ${NS} ${attributes}><path d="M0 0h1"/></svg>`);
    expect(r.info).toMatchObject({ width, height, sizeFrom });
    expect(r.codes).toEqual(codes);
  });
});

describe('the copy that is drawn', () => {
  it('has one explicit size and keeps every other attribute', () => {
    const r = read(
      `<?xml version="1.0" encoding="ISO-8859-1"?><!-- c --><svg ${NS} width='10' id="a&amp;b"\n height="5" style="width: 100%; color: red; max-height:2px"  ><rect width="3"/></svg><!-- end -->`,
    );
    expect(r.info.drawable).toBe(
      `<svg ${NS} id="a&amp;b" style=" color: red" width="10" height="5" viewBox="0 0 10 5"  ><rect width="3"/></svg>`,
    );
    // What the user copies is the input itself.
    expect(r.code).toContain('encoding="ISO-8859-1"');
  });

  it('handles an empty root and a prefixed root', () => {
    expect(read(`<svg ${NS} viewBox="0 0 1 1"/>`).info.drawable).toBe(
      `<svg ${NS} width="1" height="1" viewBox="0 0 1 1"/>`,
    );
    const r = read(`<s:svg xmlns:s="${SVG_NS}" viewBox="0 0 1 1"><s:path d="M0 0"/></s:svg>`);
    expect(r.codes).toEqual([]);
    expect(r.info.drawable).toMatch(/^<s:svg .*<\/s:svg>$/);
  });
});

describe('namespaces', () => {
  it('adds what a separate file needs and says so', () => {
    const r = read(
      '<!-- x --><svg viewBox="0 0 1 1"><defs><path id="p"/></defs><use xlink:href="#p"/></svg>',
    );
    expect(r.codes).toEqual(['SVG_NAMESPACE_ADDED']);
    expect(r.code).toBe(
      `<!-- x --><svg ${NS} xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1 1"><defs><path id="p"/></defs><use xlink:href="#p"/></svg>`,
    );
    expect(readSvg(r.code)).toMatchObject({ ok: true, code: r.code, diagnostics: [] });
  });

  it('keeps error positions right after adding them', () => {
    expect(fails('<svg>\n  <g>\n  </a>\n</svg>')).toMatchObject({
      code: 'XML_TAG_MISMATCH',
      line: 3,
      column: 3,
      offset: 14,
    });
  });
});

describe('DOCTYPE', () => {
  const doc = (subset: string, body: string) =>
    `<?xml version="1.0"?>\n<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/x.dtd" [${subset}]>\n${body}`;

  it('replaces plain text entities as old Illustrator files need', () => {
    const r = read(
      doc(
        `<!-- ]> --> <!ENTITY ns_svg "${SVG_NS}"> <!ENTITY c 'red'>`,
        '<svg xmlns="&ns_svg;" viewBox="0 0 1 1"><rect fill="&c;"/></svg>',
      ),
    );
    expect(r.codes).toEqual([]);
    expect(r.info.drawable).toContain('<rect fill="red"/>');
    expect(r.info.drawable).not.toContain('DOCTYPE');
    expect(r.code).toContain('&ns_svg;');
  });

  it('never expands nested, external or huge entities', () => {
    const svg = `<svg ${NS}><text>&b;</text></svg>`;
    expect(fails(doc('<!ENTITY a "x"><!ENTITY b "&a;&a;">', svg))?.code).toBe('XML_UNKNOWN_ENTITY');
    expect(fails(doc('<!ENTITY b SYSTEM "file:///etc/passwd">', svg))?.code).toBe(
      'XML_UNKNOWN_ENTITY',
    );
    const big = doc(
      `<!ENTITY b "${'x'.repeat(100_000)}">`,
      `<svg ${NS}><text>${'&b;'.repeat(100)}</text></svg>`,
    );
    expect(fails(big)?.code).toBe('INPUT_TOO_COMPLEX');
  });

  it('reports the original position of an error behind an entity', () => {
    const input = doc('<!ENTITY c "a longer value">', `<svg ${NS} id="&c;"><g></svg>`);
    expect(fails(input)?.offset).toBe(input.indexOf('</svg>'));
  });
});

describe('warnings', () => {
  const inside = (body: string) => read(`<svg ${NS} viewBox="0 0 1 1"><path/>${body}</svg>`);

  it.each([
    '<script>1</script>',
    '<g onclick="x()"/>',
    '<a href="java&#10;script:x()"><path/></a>',
    '<set attributeName="href" onbegin="x()"/>',
  ])('script: %s', (body) => expect(inside(body).codes).toEqual(['SVG_SCRIPT']));

  it.each([
    '<image href="https://a.example/x.png"/>',
    '<image href="photo.jpg"/>',
    '<use href="sprite.svg#a"/>',
    `<rect fill="url('b.svg#g')"/>`,
    '<style>@import "a.css";</style>',
    '<style><![CDATA[@font-face { src: url(font.woff2) }]]></style>',
    '<rect style="mask: url(m.svg)"/>',
  ])('other file: %s', (body) => expect(inside(body).codes).toEqual(['SVG_EXTERNAL_FILE']));

  it.each([
    '<use href="#a"/>',
    '<rect fill="url(#g)"/>',
    '<image href="data:image/png;base64,AA=="/>',
    '<a href="https://a.example/"><path/></a>',
    '<text on="1">url(x) onclick</text>',
  ])('nothing: %s', (body) => expect(inside(body).codes).toEqual([]));

  it('counts, names and locates them', () => {
    const r = readSvg(
      `<svg ${NS} viewBox="0 0 1 1">\n<image href="a.png"/>\n<image href="b.png"/></svg>`,
    );
    expect(r.diagnostics).toMatchObject([
      { line: 2, column: 8, message: expect.stringMatching(/2 other files.*First one: a\.png$/) },
    ]);
  });

  it('finds a sprite that draws nothing, and HTML', () => {
    const sprite = `<svg ${NS} viewBox="0 0 1 1"><symbol id="a"><path/></symbol></svg>`;
    expect(read(sprite).codes).toEqual(['SVG_NOTHING_DRAWN']);
    expect(read(sprite.replace('</svg>', '<use href="#a"/></svg>')).codes).toEqual([]);
    expect(
      inside('<foreignObject><p xmlns="http://www.w3.org/1999/xhtml">x</p></foreignObject>').codes,
    ).toEqual(['SVG_FOREIGN_OBJECT']);
  });
});

describe('drawings that multiply', () => {
  it('does not draw nested references that grow, and ignores cycles', () => {
    const levels = Array.from(
      { length: 9 },
      (_, i) => `<g id="g${i + 1}">${`<use href="#g${i}"/>`.repeat(10)}</g>`,
    ).join('');
    const bomb = read(
      `<svg ${NS} viewBox="0 0 1 1"><defs><path id="g0"/>${levels}</defs><use href="#g9"/></svg>`,
    );
    expect(bomb.info.drawable).toBeNull();
    expect(bomb.codes).toEqual(['SVG_TOO_COMPLEX_TO_DRAW']);
    const cycle = read(
      `<svg ${NS} viewBox="0 0 1 1"><g id="a"><use href="#b"/></g><g id="b"><use href="#a"/></g></svg>`,
    );
    expect(cycle.info.drawable).not.toBeNull();
    // Large but honest files stay visible.
    expect(MAX_DRAWN_ELEMENTS).toBeGreaterThan(100_000);
  });
});

describe('what is not an SVG', () => {
  it.each([
    ['  \n', 'SVG_EMPTY_INPUT'],
    ['hello', 'SVG_NOT_FOUND'],
    ['<div><svg/></div>', 'SVG_NOT_FOUND'],
    ['<!-- never closed <svg/>', 'XML_INVALID_COMMENT'],
    ['\n<!-- never closed <svg/>', 'XML_INVALID_COMMENT'],
    ['<svgfoo/>', 'SVG_NOT_FOUND'],
    ['<svg xmlns="http://example.com/"/>', 'SVG_WRONG_NAMESPACE'],
    ['<svg', 'XML_INVALID_ATTRIBUTE|XML_UNEXPECTED_EOF|XML_UNCLOSED_TAG'],
    [`<svg ${NS}/><svg/>`, 'XML_MULTIPLE_ROOTS'],
    ['<svg stroke={x}/>', 'XML_INVALID_ATTRIBUTE'],
  ])('%s', (input, code) => expect(fails(input)?.code).toMatch(new RegExp(`^(?:${code})$`)));

  it('stays quick on input made to be slow', () => {
    for (const text of [
      '<svg ' + 'a="'.repeat(200_000),
      '<!DOCTYPE ' + '['.repeat(500_000),
      '<!--'.repeat(200_000),
      `<svg ${NS}><style>${'url('.repeat(200_000)}</style></svg>`,
      `<svg ${NS}><style>${'@import '.repeat(100_000)}</style></svg>`,
      `<!DOCTYPE svg [${'<!ENTITY a '.repeat(50_000)}]><svg ${NS}/>`,
      `<svg ${NS}>${'<g>'.repeat(2_400)}${'</g>'.repeat(2_400)}</svg>`,
    ]) {
      const start = performance.now();
      readSvg(text);
      expect(performance.now() - start, text.slice(0, 30)).toBeLessThan(1_000);
    }
  });
});
