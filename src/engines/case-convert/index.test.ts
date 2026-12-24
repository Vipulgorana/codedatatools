import { describe, expect, it } from 'vitest';
import { CASE_HARD_BYTES, convertCase, engine } from './index';

describe('Case Converter', () => {
  it('converts identifiers across all 9 modes and splits acronyms, camel boundaries, and digits cleanly', () => {
    const sample = 'HTTPServer v2API_config';
    expect(convertCase(sample, { mode: 'upper' }).output).toBe('HTTPSERVER V2API_CONFIG');
    expect(convertCase(sample, { mode: 'lower' }).output).toBe('httpserver v2api_config');
    expect(convertCase(sample, { mode: 'title' }).output).toBe('Httpserver V2api_config');
    expect(convertCase(sample, { mode: 'sentence' }).output).toBe('Httpserver v2api_config');
    expect(convertCase(sample, { mode: 'camel' }).output).toBe('httpServerV2ApiConfig');
    expect(convertCase(sample, { mode: 'pascal' }).output).toBe('HttpServerV2ApiConfig');
    expect(convertCase(sample, { mode: 'snake' }).output).toBe('http_server_v_2_api_config');
    expect(convertCase(sample, { mode: 'kebab' }).output).toBe('http-server-v-2-api-config');
    expect(convertCase(sample, { mode: 'constant' }).output).toBe('HTTP_SERVER_V_2_API_CONFIG');
  });

  it('handles multi-line identifier batches, apostrophes in Title/Sentence, and Unicode caseless scripts', () => {
    const multi = 'hello world\nXMLHttpRequest';
    expect(convertCase(multi, { mode: 'snake' }).output).toBe('hello_world\nxml_http_request');

    expect(convertCase("don't stop believing", { mode: 'title' }).output).toBe(
      "Don't Stop Believing",
    );
    expect(convertCase('HELLO WORLD. second SENTENCE!', { mode: 'sentence' }).output).toBe(
      'Hello world. Second sentence!',
    );

    // Caseless scripts (Japanese) do not fail and preserve script tokens alongside ASCII
    expect(convertCase('日本語 testCase', { mode: 'snake' }).output).toBe('日本語_test_case');
  });

  it('writes names without dots, apostrophes or other punctuation', () => {
    const snake = (text: string) => convertCase(text, { mode: 'snake' }).output;
    expect(snake('user.email')).toBe('user_email');
    expect(snake("it's user's")).toBe('its_users');
    expect(snake('don\u2019t stop')).toBe('dont_stop');
    expect(snake('1,000 items')).toBe('1_000_items');
    expect(convertCase('node.js version', { mode: 'camel' }).output).toBe('nodeJsVersion');
    // A combining mark is part of its letter.
    expect(snake('नमस्ते दुनिया')).toBe('नमस्ते_दुनिया');
  });

  it('uses locale-independent Unicode case mapping by default (not Turkish dotless-i)', () => {
    expect(convertCase('i_index', { mode: 'constant' }).output).toBe('I_INDEX');
    expect(convertCase('I_INDEX', { mode: 'lower' }).output).toBe('i_index');
  });

  // The ASCII and the Unicode path must split words at the same kinds of boundary.
  it.each([
    ['HTTPServer', 'http_server', 'ÉÀÜServer', 'éàü_server'],
    ['fooBar', 'foo_bar', 'fööBär', 'föö_bär'],
    ['v2API', 'v_2_api', 'é2ÀPI', 'é_2_àpi'],
    ['aB1c', 'a_b_1_c', 'éÀ1ç', 'é_à_1_ç'],
    ['x_Y__z', 'x_y_z', 'é_À__ç', 'é_à_ç'],
  ])('splits %s and its accented form alike', (ascii, asciiOut, accented, accentedOut) => {
    expect(convertCase(ascii, { mode: 'snake' }).output).toBe(asciiOut);
    expect(convertCase(accented, { mode: 'snake' }).output).toBe(accentedOut);
  });

  it('keeps CR LF line endings in sentence case', () => {
    expect(convertCase('one TWO\r\nthree. FOUR', { mode: 'sentence' }).output).toBe(
      'One two\r\nThree. Four',
    );
  });

  it('handles digits cleanly and rejects empty or oversized input', () => {
    expect(convertCase('12345', { mode: 'camel' }).output).toBe('12345');
    const empty = engine('', { mode: 'camel' }, { progress: () => undefined });
    expect(empty.ok).toBe(false);
    if (!empty.ok) expect(empty.diagnostics[0]?.code).toBe('CASE_EMPTY_INPUT');

    const big = convertCase('a'.repeat(CASE_HARD_BYTES + 1));
    expect(big.ok).toBe(false);
    if (!big.ok) expect(big.diagnostics[0]?.code).toBe('INPUT_TOO_LARGE');
  });

  it.each([
    ['the lord of the rings', 'The Lord of the Rings'],
    ['A TALE OF TWO CITIES', 'A Tale of Two Cities'],
    ['what is it for', 'What Is It For'],
    ['star wars: a new hope', 'Star Wars: A New Hope'],
    ['war and peace\nthe old man and the sea', 'War and Peace\nThe Old Man and the Sea'],
    ['who is there? the end', 'Who Is There? The End'],
    ['of', 'Of'],
  ])('keeps small words lowercase in %j', (input, expected) => {
    expect(convertCase(input, { mode: 'title', smallWords: true }).output).toBe(expected);
  });

  it('capitalizes every word without that option, and ignores it in other styles', () => {
    const title = 'the lord of the rings';
    expect(convertCase(title, { mode: 'title' }).output).toBe('The Lord Of The Rings');
    expect(convertCase(title, { mode: 'pascal', smallWords: true }).output).toBe(
      'TheLordOfTheRings',
    );
  });
});
