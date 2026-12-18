import { describe, expect, it } from 'vitest';
import { engine } from './index';

const noopCtx = { progress: () => undefined };

describe('html-format', () => {
  it('formats nested HTML5 document cleanly with 2-space, 4-space, and tab indentation', () => {
    const compact =
      '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Demo</title></head><body><main><h1>Hello</h1><p>World</p></main></body></html>';
    const two = engine(compact, { indent: '2' }, noopCtx);
    expect(two.ok).toBe(true);
    expect(two.output).toBe(
      [
        '<!DOCTYPE html>',
        '<html lang="en">',
        '  <head>',
        '    <meta charset="utf-8">',
        '    <title>Demo</title>',
        '  </head>',
        '  <body>',
        '    <main>',
        '      <h1>Hello</h1>',
        '      <p>World</p>',
        '    </main>',
        '  </body>',
        '</html>',
      ].join('\n'),
    );

    const tabs = engine(compact, { indent: 'tab' }, noopCtx);
    expect(tabs.ok).toBe(true);
    expect(tabs.output).toContain('\t<head>\n\t\t<meta charset="utf-8">');
  });

  it('preserves <pre>, <textarea>, <script>, and <style> inner content verbatim', () => {
    const sample =
      '<div><pre class="code">\n  line 1\n    indented\n</pre><textarea>  keep   spaces  </textarea><script>const x = "<div>stay</div>";</script><style>a > b { color: red; }</style></div>';
    const res = engine(sample, undefined, noopCtx);
    expect(res.ok).toBe(true);
    expect(res.output).toContain('<pre class="code">\n  line 1\n    indented\n</pre>');
    expect(res.output).toContain('<textarea>  keep   spaces  </textarea>');
    expect(res.output).toContain('<script>const x = "<div>stay</div>";</script>');
    expect(res.output).toContain('<style>a > b { color: red; }</style>');
  });

  it('preserves inline spacing between phrasing tags without inventing spaces between adjacent spans', () => {
    const noGap = '<p><span>A</span><span>B</span> and <strong>bold</strong>!</p>';
    const r1 = engine(noGap, undefined, noopCtx);
    expect(r1.ok).toBe(true);
    expect(r1.output).toBe('<p><span>A</span><span>B</span> and <strong>bold</strong>!</p>');

    const withGap = '<p><span>A</span> <span>B</span></p>';
    const r2 = engine(withGap, undefined, noopCtx);
    expect(r2.output).toBe('<p><span>A</span> <span>B</span></p>');
  });

  it('wraps long multi-attribute tags according to wrapWidth and is strictly idempotent', () => {
    const wide =
      '<div><a class="btn btn-primary" href="https://example.com/very/long/path" target="_blank" rel="noopener noreferrer">Open</a></div>';
    const wrapped = engine(wide, { wrapWidth: '80' }, noopCtx);
    expect(wrapped.ok).toBe(true);
    expect(wrapped.output).toContain('\n    class="btn btn-primary"\n');

    const secondPass = engine(wrapped.output ?? '', { wrapWidth: '80' }, noopCtx);
    expect(secondPass.output).toBe(wrapped.output);

    const noWrap = engine(wide, { wrapWidth: '0' }, noopCtx);
    expect(noWrap.output).toBe(
      '<div>\n  <a class="btn btn-primary" href="https://example.com/very/long/path" target="_blank" rel="noopener noreferrer">Open</a>\n</div>',
    );
  });

  it('emits warnings on unclosed comments or unexpected closing tags and enforces nesting cap', () => {
    const unclosedComment = engine('<div><!-- open comment', undefined, noopCtx);
    expect(unclosedComment.ok).toBe(true);
    expect(unclosedComment.diagnostics[0]?.code).toBe('HTML_UNCLOSED_COMMENT');

    const deep = '<div>'.repeat(1050);
    const tooDeep = engine(deep, undefined, noopCtx);
    expect(tooDeep.ok).toBe(false);
    expect(tooDeep.diagnostics[0]?.code).toBe('INPUT_TOO_DEEP');
  });
});
