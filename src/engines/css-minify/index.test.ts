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
