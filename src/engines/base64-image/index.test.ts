import { describe, expect, it } from 'vitest';
import { IMAGES } from '../../../tests/fixtures/images';
import { engine, type Base64ImagePayload } from './index';

const run = (input: string) => engine(input, undefined, { progress: () => undefined });
const codes = (input: string) => run(input).diagnostics.map((d) => d.code);
const png = IMAGES[0]?.base64 ?? '';
const uri = `data:image/png;base64,${png}`;

describe('base64-image', () => {
  it.each(IMAGES)(
    'returns the exact bytes and type of $name',
    ({ format, base64, width, height }) => {
      const res = run(base64);
      const data = res.data as Base64ImagePayload;
      expect(res.ok).toBe(true);
      expect(Buffer.from(data.bytes).toString('base64')).toBe(base64);
      expect(data.image).toMatchObject({ format, width, height });
      expect(res.output).toContain(`${width} × ${height} px`);
    },
  );

  it.each([
    ['data URI', uri],
    ['upper-case scheme and extra parameter', `DATA:image/png;charset=utf-8;BASE64,${png}`],
    ['img tag', `<img alt="x" src="${uri}" width="7">`],
    ['CSS rule', `a { background: url(${uri}) no-repeat; }`],
    ['quoted JSON value', `"${png}"`],
    ['wrapped lines', `  ${png.replace(/(.{40})/g, '$1\r\n')}\n`],
    ['URL-safe alphabet', png.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')],
  ])('accepts a %s', (_, input) => {
    const res = run(input);
    expect(res.diagnostics).toEqual([]);
    expect(Buffer.from((res.data as Base64ImagePayload).bytes).toString('base64')).toBe(png);
  });

  it('warns about a wrong type, missing padding and further images', () => {
    expect(codes(`data:image/gif;base64,${png}`)).toEqual(['IMAGE_TYPE_MISMATCH']);
    const jpeg = IMAGES.find((i) => i.format === 'jpeg')?.base64 ?? '';
    expect(codes(`data:image/jpg;base64,${jpeg}`)).toEqual([]);
    expect(codes(`url("${uri}") url("${uri}")`)).toEqual(['MORE_THAN_ONE_IMAGE']);
    const padded = IMAGES.find((i) => /[+/]/.test(i.base64) && i.base64.endsWith('='));
    if (!padded) throw new Error('fixture with padding and + or / needed');
    const res = run(padded.base64.replace(/=+$/, ''));
    expect(res.ok).toBe(true);
    expect(res.diagnostics.map((d) => d.code)).toEqual(['BASE64_PADDING_ADDED']);
  });

  it('points to the problem in the original input', () => {
    const at = uri.length - 6;
    const res = run(`x\n${uri.slice(0, at)}*${uri.slice(at)}`);
    expect(res.diagnostics[0]).toMatchObject({
      code: 'BASE64_INVALID_CHARACTER',
      offset: 2 + at,
      line: 2,
      column: at + 1,
    });
  });

  it.each([
    ['  ', 'BASE64_EMPTY_INPUT'],
    ['data:image/png;base64', 'DATA_URI_INCOMPLETE'],
    ['data:image/png;base64,', 'BASE64_EMPTY_INPUT'],
    ['data:image/svg+xml,%3Csvg%3E', 'DATA_URI_NOT_BASE64'],
    ['aGVsbG8=', 'IMAGE_NOT_RECOGNIZED'],
    ['iVBOR=w0', 'BASE64_INVALID_PADDING'],
    ['iVBOR', 'BASE64_INVALID_LENGTH'],
    ['ab+-', 'BASE64_MIXED_ALPHABET'],
  ])('rejects %j with %s', (input, code) => {
    expect(run(input).ok).toBe(false);
    expect(codes(input)).toEqual([code]);
  });
});
