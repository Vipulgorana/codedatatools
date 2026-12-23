import * as prettier from 'prettier';
import * as postcssPlugin from 'prettier/plugins/postcss';
import { describe, expect, it } from 'vitest';
import { CSS_HARD_BYTES, formatCss as format } from '../css-shared';
import { engine } from './index';

async function parseWithPrettierCss(css: string): Promise<string> {
  return prettier.format(css, {
    parser: 'css',
    plugins: [postcssPlugin],
  });
}

describe('CSS Formatter', () => {
  it('formats compact CSS rules with 2-space, 4-space, and tab indentation', async () => {
    const input = 'body{color:red;margin:0 10px;}.card:hover{border:1px solid #000}';

    const r2 = format(input, { indent: '2' });
    expect(r2.ok).toBe(true);
    if (!r2.ok) return;
    expect(r2.output).toBe(
      [
        'body {',
        '  color: red;',
        '  margin: 0 10px;',
        '}',
        '.card:hover {',
        '  border: 1px solid #000',
        '}',
      ].join('\n'),
    );
    await expect(parseWithPrettierCss(r2.output ?? '')).resolves.toContain(
      'border: 1px solid #000',
    );

    const r4 = format(input, { indent: '4' });
    expect(r4.ok).toBe(true);
    if (r4.ok) expect(r4.output).toContain('\n    color: red;\n');

    const rTab = format(input, { indent: 'tab' });
    expect(rTab.ok).toBe(true);
    if (rTab.ok) expect(rTab.output).toContain('\n\tcolor: red;\n');
  });

  it('preserves comments, @media, @supports, custom properties, calc(), and cascade order', async () => {
    const input = [
      '/* header */',
      ':root{--gap:1rem;--empty: ;}',
      '@supports (display: grid){@media screen and (min-width:768px){.grid{display:grid;width:calc(100% - var(--gap));order:2;color:red;color:blue;}}}',
    ].join('');

    const res = format(input);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const out = res.output ?? '';
    expect(out).toContain('/* header */');
    expect(out).toContain('--gap: 1rem;');
    expect(out).toContain('@media screen and (min-width: 768px) {');
    expect(out).toContain('calc(100% - var(--gap))');
    expect(out.indexOf('color: red;')).toBeLessThan(out.indexOf('color: blue;'));
    await expect(parseWithPrettierCss(out)).resolves.toContain('--gap: 1rem');
  });

  it('preserves pseudo-elements and descendant pseudo selectors inside rules', () => {
    const input =
      '.nav a :hover{color:blue;}.card{&.active:focus{outline:2px solid;}::before{content:"x";}}';
    const res = format(input);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.output).toContain('.nav a :hover {');
    expect(res.output).toContain('  &.active:focus {');
    expect(res.output).toContain('  ::before {');
    expect(res.output).toContain('    content: "x";');
  });

  it('is idempotent across formatting options', () => {
    const samples = [
      'body{color:red;background:url(data:image/svg+xml,<svg></svg>);}',
      '/* a */ .x, .y { padding: 4px 8px; } @media (max-width: 480px) { .x { display: none; } }',
    ];
    for (const indent of ['2', '4', 'tab'] as const) {
      for (const s of samples) {
        const first = engine(s, { indent }, { progress: () => {} });
        expect(first.ok).toBe(true);
        if (!first.ok) continue;
        const second = engine(first.output ?? '', { indent }, { progress: () => {} });
        expect(second).toEqual(first);
      }
    }
  });

  it('rejects empty input, malformed syntax with accurate line/column, and >10 MiB input', () => {
    const empty = format('   \n  ');
    expect(empty.ok).toBe(false);
    if (!empty.ok) expect(empty.diagnostics[0]?.code).toBe('CSS_EMPTY_INPUT');

    const unclosedBrace = format('.a {\n  color: red;');
    expect(unclosedBrace.ok).toBe(false);
    if (!unclosedBrace.ok) {
      expect(unclosedBrace.diagnostics[0]?.code).toBe('CSS_UNCLOSED_BRACE');
      expect(unclosedBrace.diagnostics[0]?.line).toBe(1);
      expect(unclosedBrace.diagnostics[0]?.column).toBe(4);
    }

    const unexpectedClose = format('body { color: red; }\n}');
    expect(unexpectedClose.ok).toBe(false);
    if (!unexpectedClose.ok) {
      expect(unexpectedClose.diagnostics[0]?.code).toBe('CSS_UNEXPECTED_CLOSE_BRACE');
      expect(unexpectedClose.diagnostics[0]?.line).toBe(2);
    }

    const unclosedComment = format('body { color: red; /* oops');
    expect(unclosedComment.ok).toBe(false);
    if (!unclosedComment.ok) {
      expect(unclosedComment.diagnostics[0]?.code).toBe('CSS_UNCLOSED_COMMENT');
    }

    const oversized = format('a'.repeat(CSS_HARD_BYTES + 1));
    expect(oversized.ok).toBe(false);
    if (!oversized.ok) expect(oversized.diagnostics[0]?.code).toBe('INPUT_TOO_LARGE');
  });

  it('adds and removes no descendant combinator in a selector', () => {
    for (const selector of [
      '.btn.active',
      'a.b#c[d]:hover::before',
      '.a:hover :focus',
      '.md\\:a .b',
      '.w-1\\/2 .x',
      '.\\31  .b',
      ':is(.a, .b).c .d',
    ]) {
      const res = format(`${selector}{color:red}`);
      expect(res.output).toBe(`${selector} {\n  color: red\n}`);
      expect(format(res.output ?? '').output).toBe(res.output);
    }
  });

  it('keeps a comment inside a selector or declaration in place', () => {
    for (const [input, expected] of [
      ['.a/* x */.b{color:red}', '.a/* x */.b {\n  color: red\n}'],
      ['.a /* x */.b{color:red}', '.a /* x */.b {\n  color: red\n}'],
      ['.a/* x */ .b{color:red}', '.a/* x */ .b {\n  color: red\n}'],
      ['.a/* p:q */:hover{color:red}', '.a/* p:q */:hover {\n  color: red\n}'],
      ['.a,/* x */.b/* y */{color:red}', '.a, /* x */.b/* y */ {\n  color: red\n}'],
      ['a{color:/* x */red/* y */;top:0}', 'a {\n  color: /* x */red/* y */;\n  top: 0\n}'],
      ['a{margin:0 /* x */ auto}', 'a {\n  margin: 0 /* x */ auto\n}'],
      ['a{color/* x */:red}', 'a {\n  color/* x */: red\n}'],
      // Between rules and declarations a comment keeps its own line.
      [
        '/* 1 */a{/* 2 */top:0;/* 3 */}/* 4 */',
        '/* 1 */\na {\n  /* 2 */\n  top: 0;\n  /* 3 */\n}\n/* 4 */',
      ],
    ] as const) {
      const res = format(input);
      expect(res.output).toBe(expected);
      expect(format(res.output ?? '').output, 'formatting twice').toBe(res.output);
    }
  });

  it('writes one space after a comma and keeps an empty custom property', () => {
    expect(format('a { font: x,  y , z; color : red; --none: ; }').output).toBe(
      'a {\n  font: x, y, z;\n  color: red;\n  --none: ;\n}',
    );
  });
});
