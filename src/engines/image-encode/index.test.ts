import { describe, expect, it } from 'vitest';
import { IMAGES } from '../../../tests/fixtures/images';
import { engine, IMAGE_ENCODE_HARD_BYTES, type ImageEncodeOptions } from './index';

const run = (input: string, options?: ImageEncodeOptions) =>
  engine(input, options, { progress: () => undefined });
const SVG = '<svg xmlns="http://www.w3.org/2000/svg"><text>é</text></svg>';
const svgBase64 = Buffer.from(SVG, 'utf8').toString('base64');

describe('image-encode', () => {
  it.each(IMAGES)('writes the real type and exact bytes of $name', ({ base64 }) => {
    const binaryBytes = new Uint8Array(Buffer.from(base64, 'base64'));
    const output = run('', { binaryBytes }).output ?? '';
    expect(output).toMatch(/^data:image\/[a-z-]+;base64,/);
    expect(output.split(',')[1]).toBe(base64);
    expect(run('', { binaryBytes, format: 'base64' }).output).toBe(base64);
  });

  it('writes a data URI, HTML and CSS for SVG code', () => {
    const uri = `data:image/svg+xml;base64,${svgBase64}`;
    expect(run(SVG).output).toBe(uri);
    expect(run(SVG, { format: 'html' }).output).toBe(`<img src="${uri}" alt="">`);
    expect(run(SVG, { format: 'css' }).output).toBe(`background-image: url("${uri}");`);
  });

  it('refuses input that is not an image', () => {
    expect(run('hello').diagnostics[0]).toMatchObject({ code: 'IMAGE_NOT_RECOGNIZED' });
    const pdf = new TextEncoder().encode('%PDF-1.7');
    expect(run('', { binaryBytes: pdf }).diagnostics[0]?.message).toContain('Base64 Encoder');
    expect(run('<svg>\uD800').diagnostics[0]).toMatchObject({
      code: 'INPUT_INVALID_UNICODE',
      column: 6,
    });
    const large = new Uint8Array(IMAGE_ENCODE_HARD_BYTES + 1);
    expect(run('', { binaryBytes: large }).diagnostics[0]?.code).toBe('INPUT_TOO_LARGE');
  });
});
