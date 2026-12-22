import { describe, expect, it } from 'vitest';
import { engine, HTML_PREVIEW_HARD_BYTES, PREVIEW_POLICY, PREVIEW_PREFIX } from './index';

const run = (input: string) => engine(input, undefined, { progress: () => undefined });

describe('html-preview engine (ADR-050)', () => {
  it('puts the locked policy before everything and leaves other markup unchanged', () => {
    for (const html of [
      '<!doctype html><html><head><title>x</title></head><body>hi</body></html>',
      '<script>alert(1)</script>',
      '--><meta http-equiv="Content-Security-Policy" content="default-src *">',
      ' plain text',
    ]) {
      const result = run(html);
      expect(result.ok).toBe(true);
      expect(result.output).toBe(PREVIEW_PREFIX + html);
    }
  });

  it('disarms tags that open connections although the policy blocks their requests', () => {
    const body = (html: string) => run(html).output?.slice(PREVIEW_PREFIX.length);
    expect(body('<LINK rel=preconnect href=//t.example>')).toBe(
      '<meta rel=preconnect href=//t.example>',
    );
    expect(body('<link/rel=preconnect>')).toBe('<meta/rel=preconnect>');
    expect(body('<iframe\nsrc="//t.example">')).toBe(
      '<iframe srcdoc=&#32; src=about:blank \nsrc="//t.example">',
    );
    expect(body('<frame src=x>')).toBe('<frame srcdoc=&#32; src=about:blank  src=x>');
    expect(body('<a href="//t.example" target="_self">x</a>')).toBe(
      '<a href=about:blank target=_blank  href="//t.example" target="_self">x</a>',
    );
    // Other elements that start with the same letters are left alone.
    const others = '<article><link-card><linearGradient><abbr><address><frameset>';
    expect(body(others)).toBe(others);
  });

  it('stays linear on input made of near-matches', () => {
    const start = performance.now();
    expect(run('<link'.repeat(400_000)).ok).toBe(true);
    expect(performance.now() - start).toBeLessThan(1000);
  });

  it('allows inline styles and data: images and fonts, and nothing else', () => {
    expect(PREVIEW_POLICY.split('; ')).toEqual([
      "default-src 'none'",
      "style-src 'unsafe-inline'",
      'img-src data:',
      'font-src data:',
    ]);
    expect(PREVIEW_PREFIX).toBe(
      `<meta http-equiv="Content-Security-Policy" content="${PREVIEW_POLICY}">`,
    );
  });

  it('rejects empty and oversized input, measured in UTF-8 bytes', () => {
    expect(run(' \n\t').diagnostics[0]?.code).toBe('HTML_EMPTY_INPUT');
    expect(run('é'.repeat(HTML_PREVIEW_HARD_BYTES / 2)).ok).toBe(true);
    expect(run('é'.repeat(HTML_PREVIEW_HARD_BYTES / 2) + 'a').diagnostics[0]?.code).toBe(
      'INPUT_TOO_LARGE',
    );
  });
});
