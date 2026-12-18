import { describe, expect, it } from 'vitest';
import { engine } from './index';
import { engine as decode } from '../url-decode';

const noopCtx = { progress: () => undefined };

describe('url-encode', () => {
  it('encodes RFC 3986 reserved vs unreserved characters correctly in component vs full-URL mode', () => {
    const unreserved = 'ALPHAalpha0123-._~';
    expect(engine(unreserved, { mode: 'component' }, noopCtx).output).toBe(unreserved);
    expect(engine(unreserved, { mode: 'full' }, noopCtx).output).toBe(unreserved);

    const sampleUrl = 'https://example.com/search?q=hello world&tag=a/b+c#frag';
    expect(engine(sampleUrl, { mode: 'component' }, noopCtx).output).toBe(
      'https%3A%2F%2Fexample.com%2Fsearch%3Fq%3Dhello%20world%26tag%3Da%2Fb%2Bc%23frag',
    );
    expect(engine(sampleUrl, { mode: 'full' }, noopCtx).output).toBe(
      'https://example.com/search?q=hello%20world&tag=a/b+c#frag',
    );
  });

  it('encodes UTF-8 non-ASCII characters and emoji accurately', () => {
    const res = engine('café 🚀 日本語', { mode: 'component' }, noopCtx);
    expect(res.ok).toBe(true);
    expect(res.output).toBe('caf%C3%A9%20%F0%9F%9A%80%20%E6%97%A5%E6%9C%AC%E8%AA%9E');
  });

  it('supports optional + for space form encoding in component mode only with notice in full mode', () => {
    const form = engine('hello world+plus', { mode: 'component', plusForSpace: true }, noopCtx);
    expect(form.ok).toBe(true);
    expect(form.output).toBe('hello+world%2Bplus');

    const fullWithPlus = engine(
      'https://example.com/my path',
      { mode: 'full', plusForSpace: true },
      noopCtx,
    );
    expect(fullWithPlus.ok).toBe(true);
    expect(fullWithPlus.output).toBe('https://example.com/my%20path');
    expect(fullWithPlus.diagnostics[0]?.code).toBe('URL_FORM_SPACE_COMPONENT_ONLY');
  });

  it('rejects unpaired surrogates with exact offset rather than throwing URIError', () => {
    const res = engine('abc\uDFFFxyz', undefined, noopCtx);
    expect(res.ok).toBe(false);
    expect(res.diagnostics[0]).toMatchObject({
      code: 'INPUT_INVALID_UNICODE',
      offset: 3,
      line: 1,
      column: 4,
    });
  });

  it('enforces 5 MiB input limit and round-trips random valid Unicode strings', () => {
    const tooBig = 'a'.repeat(5 * 1024 * 1024 + 1);
    expect(engine(tooBig, undefined, noopCtx).diagnostics[0]?.code).toBe('INPUT_TOO_LARGE');

    let seed = 0x24681357;
    const rand = (n: number) => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed % n;
    };
    const pool = ['a', ' ', '+', '%', '?', '&', '=', '/', ':', '#', 'é', '中', '🚀', '\n'];
    for (let i = 0; i < 150; i++) {
      const len = 1 + rand(24);
      let s = '';
      for (let j = 0; j < len; j++) s += pool[rand(pool.length)];
      const plusForSpace = rand(2) === 0;
      const enc = engine(s, { mode: 'component', plusForSpace }, noopCtx);
      expect(enc.ok).toBe(true);
      const dec = decode(enc.output ?? '', { plusForSpace }, noopCtx);
      expect(dec.ok).toBe(true);
      expect(dec.output).toBe(s);
    }
  });
});
