/** QR codes from text, Wi-Fi access data or a contact card, as modules and as an SVG file. */
import type { Engine, EngineResult } from '../../workspace/contracts';
import { firstLoneSurrogateOffset, utf8ByteLength } from '../../workspace/utf8';
import { makeQr, QR_LEVELS, type QrLevel, type QrMatrix } from './matrix';

export { QR_LEVELS, type QrLevel, type QrMatrix } from './matrix';

export const QR_CODES = [
  'QR_EMPTY_INPUT',
  'QR_TOO_LONG',
  'QR_NO_NETWORK_NAME',
  'QR_SHORT_PASSWORD',
  'QR_LARGE_SYMBOL',
  'INPUT_INVALID_UNICODE',
] as const;

export interface QrOptions {
  level?: QrLevel;
}

export interface QrData extends QrMatrix {
  text: string;
  level: QrLevel;
  bytes: number;
}

export type WifiSecurity = 'WPA' | 'WEP' | 'nopass';
export interface WifiAccess {
  ssid: string;
  password: string;
  security: WifiSecurity;
  hidden: boolean;
}
export interface Contact {
  first: string;
  last: string;
  company: string;
  phone: string;
  email: string;
  website: string;
}

/** The format that Android and iOS cameras read. These five characters need a backslash. */
export function wifiText({ ssid, password, security, hidden }: WifiAccess): string {
  const escape = (value: string) => value.replace(/[\\;,:"]/g, '\\$&');
  const secret = security === 'nopass' ? '' : `P:${escape(password)};`;
  return `WIFI:T:${security};S:${escape(ssid)};${secret}${hidden ? 'H:true;' : ''};`;
}

/** vCard 3.0 (RFC 2426), which phones read more reliably from QR codes than 4.0. */
export function contactText(c: Contact): string {
  const escape = (value: string) => value.trim().replace(/[\\;,]/g, '\\$&');
  const line = (name: string, value: string) => (value.trim() ? [`${name}:${escape(value)}`] : []);
  const full = `${c.first.trim()} ${c.last.trim()}`.trim() || c.company;
  if (!full.trim() && !c.phone.trim() && !c.email.trim()) return '';
  return [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${escape(c.last)};${escape(c.first)};;;`,
    `FN:${escape(full || c.email || c.phone)}`,
    ...line('ORG', c.company),
    ...line('TEL', c.phone),
    ...line('EMAIL', c.email),
    ...line('URL', c.website),
    'END:VCARD',
  ].join('\r\n');
}

/** One path for all dark modules: a horizontal run of modules becomes one rectangle. */
export function qrPath(matrix: QrMatrix, margin: number): string {
  let path = '';
  matrix.dark.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (!row[x]) continue;
      const from = x;
      while (row[x + 1]) x++;
      path += `M${from + margin} ${y + margin}h${x - from + 1}v1H${from + margin}z`;
    }
  });
  return path;
}

export interface QrLook {
  dark: string;
  /** null leaves the background transparent. */
  light: string | null;
  /** In modules. The standard asks for 4. */
  margin: number;
  size: number;
}

export function qrSvg(matrix: QrMatrix, { dark, light, margin, size }: QrLook): string {
  const side = matrix.size + 2 * margin;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${side} ${side}" shape-rendering="crispEdges">`,
    ...(light ? [`<path fill="${light}" d="M0 0h${side}v${side}H0z"/>`] : []),
    `<path fill="${dark}" d="${qrPath(matrix, margin)}"/>`,
    '</svg>',
    '',
  ].join('\n');
}

/** WCAG relative luminance of a #rrggbb color, 0 for black and 1 for white. */
function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const v = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** What a scanner may trip over in the chosen colors and margin. */
export function lookProblem({ dark, light, margin }: Omit<QrLook, 'size'>): string | null {
  const foreground = luminance(dark);
  const background = light === null ? 1 : luminance(light);
  if (foreground > background)
    return 'The code is lighter than its background. Many scanner apps cannot read an inverted code.';
  if ((background + 0.05) / (foreground + 0.05) < 4)
    return 'The two colors are close in brightness, so a camera may not read the code. Choose a darker code or a lighter background.';
  if (margin < 4)
    return 'The QR standard asks for an empty margin of 4 squares. With less, keep the area around the code empty yourself.';
  return null;
}

/** Symbols above version 25 have more than 117 modules a side. */
const LARGE_VERSION = 25;

export const engine: Engine<QrOptions | undefined> = (input, options): EngineResult => {
  const level = options?.level && QR_LEVELS.includes(options.level) ? options.level : 'M';
  const fail = (code: (typeof QR_CODES)[number], message: string, offset = 0): EngineResult => ({
    ok: false,
    diagnostics: [{ severity: 'error', code, message, line: 1, column: 1, offset }],
  });
  if (input === '') return fail('QR_EMPTY_INPUT', 'Enter a link or some text for the code.');
  const lone = firstLoneSurrogateOffset(input);
  if (lone >= 0)
    return fail('INPUT_INVALID_UNICODE', 'The text contains half of a character pair.', lone);
  const wifi = /^WIFI:T:([^;]*);S:(;|(?:\\.|[^;\\])*;)(?:P:((?:\\.|[^;\\])*);)?/.exec(input);
  if (wifi?.[2] === ';') return fail('QR_NO_NETWORK_NAME', 'Enter the name of the Wi-Fi network.');
  if (wifi?.[1] === 'WPA' && (wifi[3] ?? '').replace(/\\(.)/g, '$1').length < 8)
    return fail('QR_SHORT_PASSWORD', 'A WPA password has at least 8 characters.');

  const bytes = utf8ByteLength(input);
  const matrix = bytes > 7100 ? null : makeQr(input, level);
  if (!matrix) {
    const lower = QR_LEVELS.slice(0, QR_LEVELS.indexOf(level)).some((l) => makeQr(input, l));
    return fail(
      'QR_TOO_LONG',
      `This is too much for one QR code (${bytes.toLocaleString('en-US')} bytes). ${
        lower ? 'It fits with a lower error correction, or shorten the text.' : 'Shorten the text.'
      }`,
    );
  }
  const data: QrData = { ...matrix, text: input, level, bytes };
  return {
    ok: true,
    output: `${matrix.size} × ${matrix.size} squares (version ${matrix.version}), error correction ${level}`,
    data,
    diagnostics:
      matrix.version > LARGE_VERSION
        ? [
            {
              severity: 'info',
              code: 'QR_LARGE_SYMBOL',
              message: `The code has ${matrix.size} squares on each side. Print it large, or put the text behind a link.`,
              line: 1,
              column: 1,
              offset: 0,
            },
          ]
        : [],
  };
};
