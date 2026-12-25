import type { Engine, EngineResult } from '../../workspace/contracts';

export const BARCODE_CODES = [
  'BARCODE_EMPTY_INPUT',
  'BARCODE_INVALID_CHARACTER',
  'BARCODE_INVALID_LENGTH',
  'BARCODE_CHECK_DIGIT',
] as const;
type Code = (typeof BARCODE_CODES)[number];

export type BarcodeFormat = 'code128' | 'ean13' | 'ean8' | 'upca' | 'code39';

export interface BarcodeData {
  /** One character per module: 1 is a bar, 0 a space. No quiet zone. */
  modules: string;
  /** The text to print under the bars, with any check digit that was added. */
  text: string;
  /** Empty modules needed on each side. */
  quiet: number;
}

/** Widths of bars and spaces of Code 128, values 0 to 106 (ISO/IEC 15417). */
const CODE128 = (
  '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 ' +
  '212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 ' +
  '314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 ' +
  '214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'
).split(' ');

const bars = (widths: string) =>
  [...widths].map((w, i) => (i % 2 ? '0' : '1').repeat(Number(w))).join('');

function code128(text: string): string {
  // Set C packs two digits into one symbol; set B holds printable ASCII.
  const values: number[] = [];
  let set: 'B' | 'C' = /^\d{4,}/.test(text) || /^\d\d$/.test(text) ? 'C' : 'B';
  values.push(set === 'C' ? 105 : 104);
  let i = 0;
  while (i < text.length) {
    const digits = /^\d*/.exec(text.slice(i))?.[0].length ?? 0;
    if (set === 'C') {
      if (digits >= 2) {
        values.push(Number(text.slice(i, i + 2)));
        i += 2;
      } else {
        values.push(100);
        set = 'B';
      }
    } else if (digits >= 6 || (digits >= 4 && i + digits === text.length)) {
      // An odd digit stays in set B, so the rest pairs up.
      if (digits % 2) values.push(text.charCodeAt(i++) - 32);
      values.push(99);
      set = 'C';
    } else values.push(text.charCodeAt(i++) - 32);
  }
  const check = values.reduce((sum, v, k) => sum + v * Math.max(k, 1), 0) % 103;
  return [...values, check, 106].map((v) => bars(CODE128[v] ?? '')).join('');
}

const EAN_L = [
  '0001101',
  '0011001',
  '0010011',
  '0111101',
  '0100011',
  '0110001',
  '0101111',
  '0111011',
  '0110111',
  '0001011',
];
const flip = (s: string) => [...s].map((c) => (c === '1' ? '0' : '1')).join('');
const EAN_R = EAN_L.map(flip);
const EAN_G = EAN_R.map((s) => [...s].reverse().join(''));
const PARITY = [
  'LLLLLL',
  'LLGLGG',
  'LLGGLG',
  'LLGGGL',
  'LGLLGG',
  'LGGLLG',
  'LGGGLL',
  'LGLGLG',
  'LGLGGL',
  'LGGLGL',
];

/** The GS1 check digit: weights 3 and 1 from the right. */
export function checkDigit(digits: string): number {
  const sum = [...digits].reverse().reduce((s, d, i) => s + Number(d) * (i % 2 ? 1 : 3), 0);
  return (10 - (sum % 10)) % 10;
}

function ean(digits: string): string {
  const half = digits.length === 8 ? 4 : 6;
  const first = digits.length === 13 ? Number(digits[0]) : 0;
  const body = digits.length === 13 ? digits.slice(1) : digits;
  const parity = digits.length === 8 ? 'LLLL' : (PARITY[first] ?? '');
  const left = [...body.slice(0, half)]
    .map((d, i) => (parity[i] === 'G' ? EAN_G : EAN_L)[Number(d)])
    .join('');
  const right = [...body.slice(half)].map((d) => EAN_R[Number(d)]).join('');
  return `101${left}01010${right}101`;
}

/** Code 39: nine elements per character, three of them wide. */
const CODE39_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%*';
const CODE39 = (
  '000110100 100100001 001100001 101100000 000110001 100110000 001110000 000100101 100100100 001100100 ' +
  '100001001 001001001 101001000 000011001 100011000 001011000 000001101 100001100 001001100 000011100 ' +
  '100000011 001000011 101000010 000010011 100010010 001010010 000000111 100000110 001000110 000010110 ' +
  '110000001 011000001 111000000 010010001 110010000 011010000 010000101 110000100 011000100 010101000 ' +
  '010100010 010001010 000101010 010010100'
).split(' ');

const code39 = (text: string) =>
  [...`*${text}*`]
    .map((c) =>
      [...(CODE39[CODE39_CHARS.indexOf(c)] ?? '')]
        .map((wide, i) => (i % 2 ? '0' : '1').repeat(wide === '1' ? 3 : 1))
        .join(''),
    )
    .join('0');

const LENGTHS = { ean13: 13, ean8: 8, upca: 12 } as const;

export const engine: Engine<{ format?: BarcodeFormat } | undefined> = (
  input,
  options,
): EngineResult => {
  const fail = (code: Code, message: string): EngineResult => ({
    ok: false,
    diagnostics: [{ severity: 'error', code, message, line: 1, column: 1, offset: 0 }],
  });
  const format = options?.format ?? 'code128';
  if (input === '') return fail('BARCODE_EMPTY_INPUT', 'Enter the text or number for the barcode.');
  let text = input;
  let modules: string;
  let quiet = 10;
  if (format === 'code128') {
    if (text.length > 80) return fail('BARCODE_INVALID_LENGTH', 'Use 80 characters or fewer.');
    if (!/^[ -~]+$/.test(text))
      return fail(
        'BARCODE_INVALID_CHARACTER',
        'Code 128 here takes English letters, digits, spaces and common signs.',
      );
    modules = code128(text);
  } else if (format === 'code39') {
    text = text.toUpperCase();
    if (text.length > 43) return fail('BARCODE_INVALID_LENGTH', 'Use 43 characters or fewer.');
    if (!/^[0-9A-Z\-. $/+%]+$/.test(text))
      return fail(
        'BARCODE_INVALID_CHARACTER',
        'Code 39 takes A to Z, digits, space and - . $ / + %.',
      );
    modules = code39(text);
  } else {
    const full = LENGTHS[format];
    text = text.replace(/[\s-]/g, '');
    if (!/^\d+$/.test(text))
      return fail('BARCODE_INVALID_CHARACTER', 'This barcode holds digits only.');
    if (text.length !== full && text.length !== full - 1)
      return fail(
        'BARCODE_INVALID_LENGTH',
        `Enter ${full - 1} digits, or ${full} with the check digit.`,
      );
    const check = checkDigit(text.slice(0, full - 1));
    if (text.length === full && Number(text[full - 1]) !== check)
      return fail('BARCODE_CHECK_DIGIT', `The last digit should be ${check}.`);
    text = text.slice(0, full - 1) + check;
    // A UPC-A symbol is an EAN-13 symbol with a leading zero.
    modules = ean(format === 'upca' ? `0${text}` : text);
    quiet = 11;
  }
  return {
    ok: true,
    output: `${text}\n${modules}`,
    data: { modules, text, quiet } satisfies BarcodeData,
    diagnostics: [],
  };
};
