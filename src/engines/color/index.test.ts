import { describe, expect, it } from 'vitest';
import { COLOR_CODES, convertColor, engine, type ColorData, type ColorOptions } from './index';

const rows = (input: string, options?: ColorOptions) => {
  const result = convertColor(input, options);
  expect(result.diagnostics).toEqual([]);
  return Object.fromEntries((result.data as ColorData).rows.map((r) => [r.id, r.value]));
};
const hex = (input: string) => rows(input)['hex'];
const code = (input: string, options?: ColorOptions) =>
  convertColor(input, options).diagnostics[0]?.code;

describe('color engine: reading', () => {
  it.each([
    ['#F00', '#ff0000'],
    ['#f008', '#ff000088'],
    ['0F766E', '#0f766e'],
    ['color: #0f766e;', '#0f766e'],
    ['rgb(15, 118, 110)', '#0f766e'],
    ['rgba(15, 118, 110, 0.5)', '#0f766e80'],
    ['RGB(15 118 110 / 50%)', '#0f766e80'],
    ['rgb(100% 0% 0%)', '#ff0000'],
    ['rgb(300, -20, 0)', '#ff0000'],
    ['rgb(none 255 none)', '#00ff00'],
    ['hsl(120, 100%, 25%)', '#008000'],
    ['hsl(120 100 25)', '#008000'],
    ['hsla(0.5turn, 100%, 50%, 1)', '#00ffff'],
    ['hsl(-240 100% 50%)', '#00ff00'],
    ['hsl(200grad 100% 50%)', '#00ffff'],
    ['hwb(120 0% 49.8%)', '#008000'],
    ['hwb(0 80% 80%)', '#808080'],
    ['oklch(62.8% 0.2577 29.23)', '#ff0000'],
    ['oklch(0.628 64.43% 29.23deg)', '#ff0000'],
    ['oklab(100% 0 0)', '#ffffff'],
    ['oklch(0% 0.4 20)', '#000000'],
    ['oklch(100% 0.4 20)', '#ffffff'],
    ['rebeccapurple', '#663399'],
    ['transparent', '#00000000'],
  ])('%s is %s', (input, expected) => {
    expect(hex(input)).toBe(expected);
  });

  it.each([
    ['', 'COLOR_EMPTY_INPUT'],
    ['#12345', 'COLOR_INVALID_HEX'],
    ['#ggg', 'COLOR_INVALID_HEX'],
    ['rgb(1, 2)', 'COLOR_INVALID_VALUE'],
    ['rgb(1 2 3 4)', 'COLOR_INVALID_VALUE'],
    ['rgb(1, 2, 3 / 4)', 'COLOR_INVALID_VALUE'],
    ['rgb(1 2 3 / 4 / 5)', 'COLOR_INVALID_VALUE'],
    ['rgb(1,,3)', 'COLOR_INVALID_VALUE'],
    ['rgb(1deg 2 3)', 'COLOR_INVALID_VALUE'],
    ['hsl(50% 1% 1%)', 'COLOR_INVALID_VALUE'],
    ['rgb(1 2 3', 'COLOR_INVALID_VALUE'],
    ['rgb(1e999 2 3)', 'COLOR_INVALID_VALUE'],
    ['oklch(0.5, 0.1, 20)', 'COLOR_INVALID_VALUE'],
    ['var(--brand)', 'COLOR_UNSUPPORTED'],
    ['color-mix(in srgb, red, rgb(0 0 0))', 'COLOR_UNSUPPORTED'],
    ['lab(50% 20 20)', 'COLOR_UNSUPPORTED'],
    ['constructor', 'COLOR_UNKNOWN_NAME'],
    ['blurple', 'COLOR_UNKNOWN_NAME'],
    ['a'.repeat(201), 'INPUT_TOO_LARGE'],
  ])('refuses %s', (input, expected) => {
    expect(code(input)).toBe(expected);
    expect(COLOR_CODES).toContain(expected);
  });

  it('names the background when that is the problem', () => {
    const result = convertColor('red', { background: '#12' });
    expect(result.diagnostics[0]?.message).toMatch(/^Background: /);
  });
});

describe('color engine: writing', () => {
  it('writes all formats in both notations', () => {
    expect(rows('#0f766e80')).toMatchObject({
      hex: '#0f766e80',
      rgb: 'rgba(15, 118, 110, 0.5)',
      hsl: 'hsla(175.3, 77.4%, 26.1%, 0.5)',
      oklch: 'oklch(51.09% 0.0861 186.39 / 0.5)',
    });
    expect(rows('#0f766e', { syntax: 'spaces' })).toMatchObject({
      rgb: 'rgb(15 118 110)',
      hsl: 'hsl(175.3 77.4% 26.1%)',
    });
  });

  it('gives grays no hue, and uses the usual name', () => {
    expect(rows('#808080')).toMatchObject({ hsl: 'hsl(0, 0%, 50.2%)', name: 'gray' });
    expect(rows('#808080')['oklch']).toMatch(/^oklch\(59\.99% 0 0\)$/);
    expect(rows('#0ff')['name']).toBe('cyan');
    expect(rows('#0ff8')['name']).toBeUndefined();
  });

  it('keeps every byte of HEX, RGB and HSL when read again', () => {
    for (let i = 0; i < 4096; i++) {
      const input = `#${((i * 4099) % 2 ** 24).toString(16).padStart(6, '0')}${(i % 255).toString(16).padStart(2, '0')}`;
      const written = rows(input);
      for (const id of ['hex', 'rgb', 'hsl']) expect(hex(written[id] ?? '')).toBe(input);
    }
  });

  it('lowers the chroma of colors outside sRGB and says so', () => {
    const result = convertColor('oklch(70% 0.3 150)').data as ColorData;
    expect(result.notes[0]).toContain('outside sRGB');
    const [, l, , h] =
      /oklch\(([\d.]+)% ([\d.]+) ([\d.]+)\)/.exec(
        result.rows.find((r) => r.id === 'oklch')?.value ?? '',
      ) ?? [];
    expect(Number(l)).toBeCloseTo(70, 0);
    expect(Math.abs(Number(h) - 150)).toBeLessThan(1);
  });
});

describe('color engine: contrast', () => {
  it.each([
    ['#000', '#fff', '21.00:1', 'AAA for all text'],
    ['#fff', '#fff', '1.00:1', 'Too low for text'],
    ['#777', '#fff', '4.47:1', 'AA for large text only'],
    ['#767676', '#fff', '4.54:1', 'AA for all text, AAA for large text'],
    ['#0f766e', '#ffffff', '5.47:1', 'AA for all text, AAA for large text'],
  ])('%s on %s is %s', (input, background, contrast, wcag) => {
    expect(rows(input, { background })).toMatchObject({ contrast, wcag });
  });

  it('counts transparency', () => {
    expect(rows('#0000', { background: '#123' })['contrast']).toBe('1.00:1');
    expect(rows('rgba(0,0,0,.5)')['contrast']).toBe(rows('#808080')['contrast']);
    expect((convertColor('#000', { background: '#0008' }).data as ColorData).notes[0]).toContain(
      'white is assumed',
    );
  });

  it('reads the example format of the documentation', () => {
    const result = engine('value=#fff background=#000', undefined, { progress: () => undefined });
    expect(result.output).toContain('21.00:1');
  });
});
