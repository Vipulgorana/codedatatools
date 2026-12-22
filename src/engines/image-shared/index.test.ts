import { describe, expect, it } from 'vitest';
import { IMAGES } from '../../../tests/fixtures/images';
import { detectImage, MAX_PREVIEW_PIXELS, previewVerdict } from './index';

const bytesOf = (base64: string) => new Uint8Array(Buffer.from(base64, 'base64'));
const text = (s: string) => new TextEncoder().encode(s);
const png = () => bytesOf(IMAGES[0]?.base64 ?? '');

describe('detectImage', () => {
  it.each(IMAGES)('reads format and size of $name', ({ format, width, height, base64 }) => {
    expect(detectImage(bytesOf(base64))).toMatchObject({ format, width, height });
  });

  it.each(IMAGES)('never throws on a cut-off or damaged $name', ({ base64 }) => {
    const whole = bytesOf(base64);
    for (let n = 0; n <= whole.length; n++)
      expect(() => detectImage(whole.slice(0, n))).not.toThrow();
    for (let n = 0; n < Math.min(whole.length, 120); n++) {
      const damaged = whole.slice();
      damaged[n] = 0xff;
      expect(() => detectImage(damaged)).not.toThrow();
    }
  });

  it.each([
    ['plain', '<svg xmlns="http://www.w3.org/2000/svg"/>'],
    ['byte order mark and line break', '\uFEFF\n<svg>'],
    [
      'declaration, comment and doctype',
      '<?xml version="1.0"?>\n<!-- <html> -->\n<!DOCTYPE svg PUBLIC "a" "b">\n<svg >',
    ],
    ['doctype with entities', '<!DOCTYPE svg [ <!ENTITY a "b"> ]\n>\n<svg/>'],
    ['prefixed element', '<s:svg xmlns:s="http://www.w3.org/2000/svg"/>'],
  ])('recognises SVG: %s', (_, source) => {
    expect(detectImage(text(source))).toMatchObject({ format: 'svg', width: null });
  });

  it.each([
    '',
    'BM',
    'BMW is a car maker, not a bitmap file',
    '<html><svg/></html>',
    '<svgfoo>',
    '<!-- never closed <svg>',
    '<?xml <svg>',
    '%PDF-1.7',
    'RIFF0000WAVE',
  ])('does not take %j for an image', (source) => {
    expect(detectImage(text(source))).toBeNull();
  });
});

describe('previewVerdict', () => {
  it('refuses a small file that declares a huge or unreadable size', () => {
    const bomb = png();
    const v = new DataView(bomb.buffer);
    v.setUint32(16, 50_000);
    v.setUint32(20, 50_000);
    const info = detectImage(bomb);
    expect(info).toMatchObject({ width: 50_000, height: 50_000 });
    expect(info && previewVerdict(info)).toBe('too-large');

    const cut = detectImage(png().slice(0, 20));
    expect(cut && previewVerdict(cut)).toBe('unknown-size');
  });

  it('allows images up to the limit and any SVG', () => {
    const base = detectImage(png());
    if (!base) throw new Error('fixture');
    expect(previewVerdict({ ...base, width: MAX_PREVIEW_PIXELS, height: 1 })).toBe('ok');
    expect(previewVerdict({ ...base, width: MAX_PREVIEW_PIXELS + 1, height: 1 })).toBe('too-large');
    expect(previewVerdict({ ...base, format: 'svg', width: null, height: null })).toBe('ok');
  });
});
