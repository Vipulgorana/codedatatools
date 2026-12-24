import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  contactText,
  engine,
  lookProblem,
  qrPath,
  qrSvg,
  wifiText,
  type QrData,
  type QrLevel,
} from './index';
import { makeQr } from './matrix';

const ctx = { progress: () => undefined };
/** Made with segno 1.6, an independent generator. Only symbols where both chose the same mask. */
const symbols = JSON.parse(readFileSync('tests/fixtures/qr-symbols.json', 'utf8')) as {
  version: number;
  level: QrLevel;
  text: string;
  rows: string[];
}[];
const data = (text: string, level?: QrLevel) =>
  engine(text, level && { level }, ctx).data as QrData;
const code = (text: string, level?: QrLevel) =>
  engine(text, level && { level }, ctx).diagnostics[0]?.code;

describe('symbols', () => {
  it.each(symbols.map((s) => [`version ${s.version}-${s.level}`, s] as const))(
    '%s has the same modules as the reference',
    (_name, s) => {
      const matrix = makeQr(s.text, s.level);
      expect(matrix?.version).toBe(s.version);
      expect(matrix?.dark.map((row) => row.map((on) => (on ? '1' : '0')).join(''))).toEqual(s.rows);
    },
  );

  it('fills the largest symbol to the last character of ISO/IEC 18004, table 7', () => {
    for (const [level, digits, letters, bytes] of [
      ['L', 7089, 4296, 2953],
      ['M', 5596, 3391, 2331],
      ['Q', 3993, 2420, 1663],
      ['H', 3057, 1852, 1273],
    ] as const) {
      for (const [ch, count] of [
        ['7', digits],
        ['A', letters],
        ['a', bytes],
      ] as const) {
        expect(data(ch.repeat(count), level).version, `${level} ${ch}`).toBe(40);
        expect(code(ch.repeat(count + 1), level), `${level} ${ch}`).toBe('QR_TOO_LONG');
      }
    }
  });

  it('counts UTF-8 bytes, not characters', () => {
    expect(data('é'.repeat(7)).version).toBe(1); // 14 bytes fit in 1-M
    expect(data('é'.repeat(8)).version).toBe(2);
  });
});

describe('content', () => {
  it('writes Wi-Fi details in the format of ZXing and escapes special characters', () => {
    expect(
      wifiText({ ssid: 'Guest', password: 'blue-kettle-42', security: 'WPA', hidden: false }),
    ).toBe('WIFI:T:WPA;S:Guest;P:blue-kettle-42;;');
    expect(wifiText({ ssid: 'a;b,c:"d\\', password: '', security: 'nopass', hidden: true })).toBe(
      'WIFI:T:nopass;S:a\\;b\\,c\\:\\"d\\\\;H:true;;',
    );
  });

  it('writes a contact as a vCard, and nothing for empty fields', () => {
    const empty = { first: '', last: '', company: '', phone: '', email: '', website: '' };
    expect(contactText(empty)).toBe('');
    expect(contactText({ ...empty, first: 'Ada', last: 'King; Noel', phone: '+44 1' })).toBe(
      [
        'BEGIN:VCARD',
        'VERSION:3.0',
        'N:King\\; Noel;Ada;;;',
        'FN:Ada King\\; Noel',
        'TEL:+44 1',
        'END:VCARD',
      ].join('\r\n'),
    );
  });

  it('explains what is missing', () => {
    expect(code('')).toBe('QR_EMPTY_INPUT');
    expect(code('\ud800')).toBe('INPUT_INVALID_UNICODE');
    expect(code(wifiText({ ssid: '', password: 'x', security: 'WPA', hidden: false }))).toBe(
      'QR_NO_NETWORK_NAME',
    );
    expect(code(wifiText({ ssid: 'a', password: 'seven77', security: 'WPA', hidden: false }))).toBe(
      'QR_SHORT_PASSWORD',
    );
    expect(
      code(wifiText({ ssid: 'a', password: '\\\\\\\\', security: 'WPA', hidden: false })),
    ).toBe('QR_SHORT_PASSWORD');
    expect(code('x'.repeat(1300))).toBe('QR_LARGE_SYMBOL');
    expect(engine('x'.repeat(2800), { level: 'M' }, ctx).diagnostics[0]?.message).toContain(
      'lower error correction',
    );
    expect(engine('x'.repeat(2960), { level: 'L' }, ctx).diagnostics[0]?.message).not.toContain(
      'lower',
    );
  });
});

describe('drawing', () => {
  it('draws exactly the dark modules, moved by the margin', () => {
    const qr = data('1');
    const drawn = Array.from({ length: qr.size + 4 }, () =>
      new Array<boolean>(qr.size + 4).fill(false),
    );
    for (const m of qrPath(qr, 2).matchAll(/M(\d+) (\d+)h(\d+)v1H\d+z/g))
      for (let i = 0; i < Number(m[3]); i++) {
        const row = drawn[Number(m[2])];
        if (row) row[Number(m[1]) + i] = true;
      }
    expect(drawn.slice(2, -2).map((r) => r.slice(2, -2))).toEqual(
      qr.dark.map((r) => r.map(Boolean)),
    );
    expect(drawn.flat().filter(Boolean)).toHaveLength(qr.dark.flat().filter(Boolean).length);
  });

  it('writes an SVG with or without a background', () => {
    const svg = qrSvg(data('1'), { dark: '#112233', light: '#ffffff', margin: 4, size: 512 });
    expect(svg).toContain('viewBox="0 0 29 29"');
    expect(svg).toContain('width="512"');
    expect(svg).toContain('#112233');
    expect(svg).toContain('#ffffff');
    expect(qrSvg(data('1'), { dark: '#000000', light: null, margin: 0, size: 512 })).not.toContain(
      '#ffffff',
    );
  });

  it('warns about colors and borders that phones have trouble with', () => {
    const look = { dark: '#000000', light: '#ffffff', margin: 4 };
    expect(lookProblem(look)).toBeNull();
    expect(lookProblem({ ...look, dark: '#ffffff', light: '#000000' })).toBeTruthy();
    expect(lookProblem({ ...look, dark: '#ffee00' })).toBeTruthy();
    expect(lookProblem({ ...look, margin: 0 })).toBeTruthy();
  });
});
