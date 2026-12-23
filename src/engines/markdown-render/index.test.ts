import { describe, expect, it } from 'vitest';
import spec from '../../../tests/fixtures/commonmark-0.31.2.json';
import { engine, type MarkdownData, type MarkdownOptions } from './index';
import { isSafeAddress } from './ast';

const run = (input: string, options?: MarkdownOptions) =>
  engine(input, options, { progress: () => undefined });
const html = (input: string, options?: MarkdownOptions) => run(input, options).output;
const raw = (input: string) => html(input, { html: 'raw' });

describe('CommonMark 0.31.2 specification examples', () => {
  /** GFM turns bare addresses into links; CommonMark leaves them as text. */
  const BARE_ADDRESS = new Map([
    [602, '<p>&lt;<a href="https://foo.bar/baz">https://foo.bar/baz</a> bim&gt;</p>\n'],
    [606, '<p>&lt;<a href="mailto:foo+@bar.example.com">foo+@bar.example.com</a>&gt;</p>\n'],
    [608, '<p>&lt; <a href="https://foo.bar">https://foo.bar</a> &gt;</p>\n'],
    [611, '<p><a href="https://example.com">https://example.com</a></p>\n'],
    [612, '<p><a href="mailto:foo@bar.example.com">foo@bar.example.com</a></p>\n'],
  ]);
  const examples = spec.examples as [number, string, string, string][];

  it('has every example', () => expect(examples).toHaveLength(652));

  it.each(examples)('%i %s', (number, _section, markdown, expected) => {
    expect(raw(markdown)).toBe(BARE_ADDRESS.get(number) ?? expected);
  });
});

/** Expected results follow the GitHub Flavored Markdown specification and its reference parser. */
describe('GitHub Flavored Markdown', () => {
  it('builds tables with alignment, missing and extra cells, and escaped pipes', () => {
    expect(html('| a | b |\n| :- | -: |\n| `x \\| y` |\n| 1 | 2 | 3 |')).toBe(
      '<table>\n<thead>\n<tr>\n<th align="left">a</th>\n<th align="right">b</th>\n</tr>\n</thead>\n<tbody>\n' +
        '<tr>\n<td align="left"><code>x | y</code></td>\n<td align="right"></td>\n</tr>\n' +
        '<tr>\n<td align="left">1</td>\n<td align="right">2</td>\n</tr>\n</tbody>\n</table>\n',
    );
  });

  it('ends a table at a blank line or another block, and needs matching columns', () => {
    expect(html('| a |\n| - |\n> q')).toContain('</table>\n<blockquote>');
    expect(html('| a |\n| - |\n\nb')).toContain('</table>\n<p>b</p>');
    expect(html('| a | b |\n| - |')).toBe('<p>| a | b |\n| - |</p>\n');
    expect(html('text\na | b\n-- | --')).toMatch(/^<p>text<\/p>\n<table>/);
  });

  it('marks task list items', () => {
    expect(html('- [x] a\n- [ ] b\n- [] c')).toBe(
      '<ul>\n<li><input type="checkbox" checked="" disabled="" /> a</li>\n' +
        '<li><input type="checkbox" disabled="" /> b</li>\n<li>[] c</li>\n</ul>\n',
    );
  });

  it('strikes text between one or two matching tildes only', () => {
    expect(html('~~a~~ ~b~ ~~c~ ~~~d~~~')).toBe('<p><del>a</del> <del>b</del> ~~c~ ~~~d~~~</p>\n');
  });

  it.each([
    ['www.example.com.', '<a href="http://www.example.com">www.example.com</a>.'],
    [
      '(https://a.example/b_(c))',
      '(<a href="https://a.example/b_(c)">https://a.example/b_(c)</a>)',
    ],
    [
      'https://a.example/?q=1&copy;',
      '<a href="https://a.example/?q=1">https://a.example/?q=1</a>©',
    ],
    ['_https://a.example_', '<em><a href="https://a.example">https://a.example</a></em>'],
    ['见https://a.example', '见<a href="https://a.example">https://a.example</a>'],
    ['a.b-c_d@e.example', '<a href="mailto:a.b-c_d@e.example">a.b-c_d@e.example</a>'],
    ['awww.example.com a@b a@b.c-', 'awww.example.com a@b a@b.c-'],
    ['[www.a.example](/x)', '<a href="/x">www.a.example</a>'],
    ['`https://a.example`', '<code>https://a.example</code>'],
  ])('links bare addresses: %s', (input, expected) => {
    expect(html(input)).toBe(`<p>${expected}</p>\n`);
  });
});

describe('safe output', () => {
  it('shows tags as text and keeps only bare inline tags', () => {
    expect(html('<kbd>S</kbd> <b class="x">y</b> <u>z')).toBe(
      '<p><kbd>S</kbd> &lt;b class=&quot;x&quot;&gt;y&lt;/b&gt; &lt;u&gt;z</p>\n',
    );
    expect(html('<div onclick="x()">\n*a*\n</div>')).toBe(
      '<pre><code>&lt;div onclick=&quot;x()&quot;&gt;\n*a*\n&lt;/div&gt;\n</code></pre>\n',
    );
    expect(html('a <!-- b --> c\n\n<!--\nd\n-->\n')).toBe('<p>a  c</p>\n');
  });

  it.each([
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    '&#106;avascript:alert(1)',
    'java&#x73;cript&colon;alert(1)',
    'vbscript:x',
    'data:text/html,x',
    'file:///etc/passwd',
    'blob:https://a.example/1',
    'unknown:x',
  ])('drops the address %s from links and images', (address) => {
    expect(html(`[a](${address}) ![b](${address}) [c]\n\n[c]: ${address}`)).toBe('<p>a b c</p>\n');
  });

  it('cannot be fooled by white space or control characters before or inside a scheme', () => {
    for (const address of [
      '<\tjavascript:x>',
      '<java\tscript:x>',
      '&#1;javascript:x',
      '&#10;javascript:x',
    ]) {
      const href = /href="([^"]*)"/.exec(html(`[a](${address})`) ?? '')?.[1] ?? '';
      // A browser resolves what is left as a relative address.
      if (href) expect(new URL(href, 'https://site.example/').protocol, address).toBe('https:');
    }
    expect(isSafeAddress('javascript:x')).toBe(false);
  });

  /** Independent check: a tiny tokenizer that accepts only the tags and attributes we mean to write. */
  it('writes nothing but expected tags for random hostile input', () => {
    const PARTS = [
      '<',
      '>',
      '"',
      "'",
      '`',
      '``',
      '[',
      ']',
      '(',
      ')',
      '![',
      '*',
      '**',
      '_',
      '~~',
      '\n',
      '\n\n',
      '    ',
      '- ',
      '1. ',
      '> ',
      '|',
      '| - |\n',
      '\\',
      '&',
      '&lt;',
      '&#60;',
      '&quot;',
      '<script>',
      '</script>',
      '<b>',
      '</b>',
      '<b onclick=x>',
      '<img src=x onerror=y>',
      '<!--',
      '-->',
      '<![CDATA[',
      ']]>',
      '<?',
      '?>',
      '```\n',
      '```a"><script>\n',
      'javascript:x',
      '[a]: ',
      '/u "t"',
      'www.a.b',
      'https://a.b/"onmouseover=x',
      '<https://a.b/">',
      ' ',
      'a',
      '# ',
      '[x] ',
      '\0',
      '\ud800',
    ];
    const ALLOWED =
      /<(?:\/?(?:p|h[1-6]|em|strong|del|code|pre|ul|ol|li|blockquote|table|thead|tbody|tr|th|td|b)|\/a|(?:br|hr) \/|ol start="\d+"|t[hd] align="(?:left|center|right)"|code class="language-[^"<>]*"|a href="[^"<>]*"(?: title="[^"<>]*")?|img src="[^"<>]*" alt="[^"<>]*"(?: title="[^"<>]*")? \/|input type="checkbox"(?: checked="")? disabled="" \/)>/g;
    let seed = 20261223;
    const random = (n: number) => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return Math.floor((seed / 2 ** 32) * n);
    };
    for (let i = 0; i < 20_000; i++) {
      const input = Array.from({ length: 1 + random(14) }, () => PARTS[random(PARTS.length)]).join(
        '',
      );
      const output = html(input) ?? '';
      const rest = output.replace(ALLOWED, '');
      if (/[<>]/.test(rest) || /(?:href|src)="javascript:/i.test(output))
        expect.fail(`${JSON.stringify(input)} → ${output}`);
    }
  });
});

describe('options, data and limits', () => {
  it('writes a full page titled after the first heading', () => {
    const page = html('Intro\n\n## A *<b>* & B', { document: 'page' });
    expect(page).toMatch(/^<!doctype html>\n/);
    expect(page).toContain('<title>A  &amp; B</title>');
    expect(html('x', { document: 'page' })).toContain('<title>Document</title>');
  });

  it('keeps HTML and addresses only on request, and gives the preview the same data', () => {
    const input = '<i class="x">a</i> [b](javascript:c)';
    expect(raw(input)).toBe('<p><i class="x">a</i> <a href="javascript:c">b</a></p>\n');
    expect(run(input, { html: 'raw' }).data).toEqual(run(input).data);
  });

  it('accepts empty input, a byte order mark and every line ending', () => {
    expect(html('')).toBe('');
    expect(html(' \n\t')).toBe('');
    expect(html('\uFEFF# a\r\nb\rc')).toBe('<h1>a</h1>\n<p>b\nc</p>\n');
  });

  it('refuses input that is too large or would grow too much', () => {
    expect(run('é'.repeat(1024 * 1024 + 1)).diagnostics[0]?.code).toBe('INPUT_TOO_LARGE');
    const wide = `${'|a'.repeat(2000)}\n${'|-'.repeat(2000)}\n${'b\n'.repeat(2000)}`;
    expect(run(wide).diagnostics[0]?.code).toBe('INPUT_TOO_COMPLEX');
  });

  it('bounds the text that repeated references add', () => {
    const input = `[a]: /${'u'.repeat(50_000)}\n\n${'[a] '.repeat(50_000)}`;
    expect(html(input)?.length).toBeLessThan(1_000_000);
  });

  it.each([
    ['quotes', '> '.repeat(60) + 'end'],
    ['lists', '- '.repeat(60) + 'end'],
    ['emphasis', `${'*a **a '.repeat(60)}end${' a** a*'.repeat(60)}`],
    ['brackets', `${'*'.repeat(3000)}end${'*'.repeat(3000)}`],
  ])('keeps the text of %s nested too deeply', (_, input) => {
    const result = run(input);
    expect(result.diagnostics.map((d) => d.code)).toEqual(['MARKDOWN_NESTING_LIMIT']);
    expect(result.output).toContain('end');
    let depth = 0;
    const measure = (value: unknown, level: number): void => {
      depth = Math.max(depth, level);
      if (value && typeof value === 'object')
        for (const child of Object.values(value)) measure(child, level + 1);
    };
    measure((result.data as MarkdownData).blocks, 0);
    expect(depth).toBeLessThan(400);
  });

  // Patterns that make a naive Markdown parser rescan its input; each is about 100–200 KB.
  const N = 20_000;
  it.each([
    ['emphasis openers', '*a '.repeat(N)],
    ['emphasis closers', 'a** '.repeat(N)],
    ['mixed delimiters', 'a***b~c_d'.repeat(N)],
    ['open brackets', '['.repeat(N * 4)],
    ['images before links', '!['.repeat(N) + '[a](b)'.repeat(N)],
    ['unfinished links', '[a](<b'.repeat(N)],
    ['unfinished titles', '[a](b "'.repeat(N)],
    ['unfinished comments', 'x<!-- <? <![CDATA[ <!A'.repeat(N / 2)],
    ['unfinished tags', '<a b="'.repeat(N)],
    ['bare addresses', '_www.'.repeat(N)],
    ['address punctuation', `https://a.b/${')'.repeat(N * 4)}`],
    ['at signs', 'a@'.repeat(N * 2)],
    ['definitions', '[a]: /u\n'.repeat(N)],
    ['blank items', '- \n'.repeat(N)],
    ['quote markers', `${'>'.repeat(100)}a\n`.repeat(1000)],
    ['tag pairs', '<b>'.repeat(N) + '</i>'.repeat(N) + '</b>'.repeat(N)],
    ['tick runs', Array.from({ length: 500 }, (_, i) => 'e' + '`'.repeat(i)).join('')],
  ])('stays fast on %s', (_, input) => {
    const start = performance.now();
    run(input);
    expect(performance.now() - start).toBeLessThan(1_000);
  });
});
