import { describe, expect, it } from 'vitest';
import { engine } from './index';

const noopCtx = { progress: () => undefined };

describe('url-decode', () => {
  it('decodes RFC 3986 percent-encoded UTF-8 strings and preserves literal + unless form mode is active', () => {
    const resDefault = engine('hello+world%20caf%C3%A9%2B%F0%9F%9A%80', undefined, noopCtx);
    expect(resDefault.ok).toBe(true);
    expect(resDefault.output).toBe('hello+world café+🚀');

    const resForm = engine('hello+world%2Bplus', { plusForSpace: true }, noopCtx);
    expect(resForm.ok).toBe(true);
    expect(resForm.output).toBe('hello world+plus');
  });

  it('diagnoses malformed % escape sequences with exact line/column/offset instead of throwing', () => {
    const truncated = engine('a%2', undefined, noopCtx);
    expect(truncated.ok).toBe(false);
    expect(truncated.diagnostics[0]).toMatchObject({
      code: 'URL_INVALID_PERCENT',
      line: 1,
      column: 2,
      offset: 1,
    });

    const badHex = engine('line1\nfoo%2Gbar', undefined, noopCtx);
    expect(badHex.ok).toBe(false);
    expect(badHex.diagnostics[0]).toMatchObject({
      code: 'URL_INVALID_PERCENT',
      line: 2,
      column: 4,
      offset: 9,
    });
  });

  it('diagnoses invalid UTF-8 byte runs at the exact failing %XX offset', () => {
    const badUtf8 = engine('ok%C3%28end', undefined, noopCtx);
    expect(badUtf8.ok).toBe(false);
    expect(badUtf8.diagnostics[0]).toMatchObject({
      code: 'URL_INVALID_UTF8',
      line: 1,
      column: 3,
      offset: 2,
    });

    const trailingBad = engine('ok%C3%A9%FF', undefined, noopCtx);
    expect(trailingBad.ok).toBe(false);
    expect(trailingBad.diagnostics[0]).toMatchObject({
      code: 'URL_INVALID_UTF8',
      offset: 8,
      column: 9,
    });
  });

  it('emits an explicit double-encoding hint when decoded output still contains %XX sequences', () => {
    const res = engine('q%3Dhello%2520world', undefined, noopCtx);
    expect(res.ok).toBe(true);
    expect(res.output).toBe('q=hello%20world');
    expect(res.diagnostics[0]?.code).toBe('URL_DOUBLE_ENCODING_HINT');
  });
});
