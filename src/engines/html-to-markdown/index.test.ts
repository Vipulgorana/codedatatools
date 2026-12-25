import { describe, expect, it } from 'vitest';
import { engine } from './index';

const ctx = { progress: () => undefined };

const code = (input: string) => engine(input, undefined, ctx).diagnostics[0]?.code;

const md = (input: string) => engine(input, undefined, ctx).output;

describe('HTML to Markdown', () => {
  it('keeps headings, lists, links, code and tables', () => {
    expect(md('<h2>T</h2><ul><li><a href="/a">x</a></li></ul>')).toBe('## T\n\n- [x](/a)\n');
    expect(md('<pre><code class="language-js">a &lt; b</code></pre>')).toBe('```js\na < b\n```\n');
    expect(md('<table><tr><th>a</th></tr></table>')).toBeDefined();
    expect(md('<table><tr><th>a<th>b<tr><td>1<td>2</table>')).toBe(
      '| a | b |\n| --- | --- |\n| 1 | 2 |\n',
    );
  });
  it('keeps text that looks like tags as text and drops scripts', () => {
    expect(md('<p>use &lt;Name&gt;</p><script>x()</script>')).toBe('use \\<Name>\n');
  });
  it('names empty results', () => {
    expect(code('')).toBe('HTML_EMPTY_INPUT');
    expect(code('<script>x()</script>')).toBe('HTML_NO_TEXT');
    expect(code('<div>'.repeat(500))).toBe('INPUT_TOO_COMPLEX');
  });
});
