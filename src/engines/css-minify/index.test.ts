import * as prettier from 'prettier';
import * as postcssPlugin from 'prettier/plugins/postcss';
import { describe, expect, it } from 'vitest';
import { CSS_HARD_BYTES, minifyCss as minify } from '../css-shared';
import { engine } from './index';

async function assertValidCssOracle(css: string): Promise<string> {
  return prettier.format(css, {
    parser: 'css',
    plugins: [postcssPlugin],
  });
}

describe('CSS Minifier', () => {
  it('safely strips insignificant whitespace and standard comments while preserving /*! */ comments, custom properties, calc() spacing, and media keyword spaces', async () => {
    const input = [
      '/*! License banner */',
      '/* Strip normal comment */',
      ':root {',
      '  --gap: 1rem;',
      '  --blank: ;',
      '}',
      '@media screen and (min-width: 768px) {',
      '  .card :hover {',
      '    width: calc(100% - var(--gap));',
      '    margin: calc(-1rem + 8px);',
      '    color: red;',
      '  }',
      '}',
    ].join('\n');

    const res = minify(input);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const out = res.output ?? '';
    expect(out).toContain('/*! License banner */');
    expect(out).not.toContain('Strip normal comment');
    expect(out).toContain('--gap:1rem;');
    expect(out).toContain('--blank: ;');
    expect(out).toContain('@media screen and (min-width:768px){');
    expect(out).toContain('.card :hover{');
    expect(out).toContain('calc(100% - var(--gap))');
    expect(out).toContain('calc(-1rem + 8px)');
    // Default safe mode preserves rules & semicolons verbatim
    expect(out).toContain('color:red;}');

    const reparsed = await assertValidCssOracle(out);
    expect(reparsed).toContain('calc(100% - var(--gap))');
  });

  it('supports optional restructure cleanup without merging declarations or altering cascade order', async () => {
    const input = ['.empty {   }', '.box {', '  color: red;', '  color: blue;', '}'].join('\n');

    const safeDefault = minify(input, { restructure: false });
    expect(safeDefault.ok).toBe(true);
    if (safeDefault.ok) {
      expect(safeDefault.output).toContain('.empty{}');
      expect(safeDefault.output).toContain('color:blue;}');
    }

    const withRestructure = engine(input, { restructure: true }, { progress: () => {} });
    expect(withRestructure.ok).toBe(true);
    if (!withRestructure.ok) return;
    const out = withRestructure.output ?? '';
    expect(out).not.toContain('.empty');
    expect(out).toBe('.box{color:red;color:blue}');
    expect(out.indexOf('color:red')).toBeLessThan(out.indexOf('color:blue'));
    await expect(assertValidCssOracle(out)).resolves.toContain('color: blue');
  });

  // Expected output follows CSS Syntax 3, Selectors 4 and the calc() grammar, not the engine.
  it.each([
    ['.a { & .b { x: y } }', '.a{& .b{x:y}}'],
    ['.a & > .b + .c, * + * { x: y }', '.a &>.b+.c,*+*{x:y}'],
    ['.a * .b, .a:hover :focus { x: y }', '.a * .b,.a:hover :focus{x:y}'],
    ['[a] [b], :is(.a) .b { x: y }', '[a] [b],:is(.a) .b{x:y}'],
    ['li:nth-child( 2n + 1 of .x ) { x: y }', 'li:nth-child(2n+1 of .x){x:y}'],
    ['@container side (width > 20em) { a { x: y } }', '@container side (width>20em){a{x:y}}'],
    ['@scope (.a) to (.b) { c { x: y } }', '@scope(.a) to (.b){c{x:y}}'],
    ['a { b: hypot( 1px + 2px , -1px ) }', 'a{b:hypot(1px + 2px,-1px)}'],
    ['a { b: -webkit-calc(100% - 2 * 5px) }', 'a{b:-webkit-calc(100% - 2*5px)}'],
    ['a { --sum: 1px + 2px; --none: ; }', 'a{--sum:1px + 2px;--none: ;}'],
    [
      'a { grid-area: 1 / 2; margin: 1px -2px !important }',
      'a{grid-area:1/2;margin:1px -2px!important}',
    ],
    ['.a\\! .b, .w-1\\/2 .c, .\\31  .d { x: y }', '.a\\! .b,.w-1\\/2 .c,.\\31  .d{x:y}'],
    ['.a/* c */.b { margin: 1px/**/2px }', '.a.b{margin:1px 2px}'],
    ['.a /*! keep */ .b { x: y }', '.a/*! keep */ .b{x:y}'],
  ])('keeps the spaces that have a meaning: %s', (input, expected) => {
    expect(minify(input).output).toBe(expected);
    expect(minify(expected).output).toBe(expected);
  });

  it.each([
    ['@media print { .ad { } }', ''],
    ['@media print { .ad { } .b { x: y; } }', '@media print{.b{x:y}}'],
    ['.a { x: y; .b { } }', '.a{x:y;}'],
    ['@layer base { } @keyframes k { }', '@layer base{}@keyframes k{}'],
    ['a { --empty: ; } b { --block: {} }', 'a{--empty: }b{--block:{}}'],
    ['a { /*! keep */ }', 'a{/*! keep */}'],
  ])('removes empty rules without an error: %s', (input, expected) => {
    const res = minify(input, { restructure: true });
    expect(res.diagnostics).toEqual([]);
    expect(res.output).toBe(expected);
  });

  it('is idempotent and verifies output tokenizes cleanly', () => {
    const css =
      '/*! v1 */ @supports (display: grid) { .a, .b { grid-template-columns: repeat(2, minmax(0, 1fr)); } }';
    const first = minify(css);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const second = minify(first.output ?? '');
    expect(second).toEqual(first);
  });

  it('rejects unclosed strings, unclosed comments, mismatched braces, and >10 MiB inputs cleanly', () => {
    const badStr = minify('.a { content: "unterminated; }');
    expect(badStr.ok).toBe(false);
    if (!badStr.ok) expect(badStr.diagnostics[0]?.code).toBe('CSS_UNCLOSED_STRING');

    const badComment = minify('body { color: red; } /* open');
    expect(badComment.ok).toBe(false);
    if (!badComment.ok) expect(badComment.diagnostics[0]?.code).toBe('CSS_UNCLOSED_COMMENT');

    const badParen = minify('.a { width: calc(100% - 10px; }');
    expect(badParen.ok).toBe(false);
    if (!badParen.ok) expect(badParen.diagnostics[0]?.code).toBe('CSS_UNCLOSED_PAREN');

    const tooBig = minify('a'.repeat(CSS_HARD_BYTES + 1));
    expect(tooBig.ok).toBe(false);
    if (!tooBig.ok) expect(tooBig.diagnostics[0]?.code).toBe('INPUT_TOO_LARGE');
  });
});
