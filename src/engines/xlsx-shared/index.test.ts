import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { deflateRaw, DeflateError, inflateRaw } from './deflate';
import { columnIndex, columnName, dateToSerial, escapeXmlText, serialToDate } from './index';
import { openWorkbook, WorkbookError } from './read';

/** Repeatable noise, so that a failure can be repeated. */
function noise(length: number, values: number): Uint8Array {
  let seed = 1;
  return Uint8Array.from({ length }, () => {
    seed = (seed * 48271) % 2147483647;
    return seed % values;
  });
}
const samples: [string, Uint8Array][] = [
  ['nothing', new Uint8Array()],
  ['one byte', Uint8Array.of(7)],
  ['one long run', new Uint8Array(70_000)],
  ['XML', new TextEncoder().encode('<c r="A1"><v>12</v></c>'.repeat(5000))],
  ['noise', noise(50_000, 256)],
  ['few values', noise(200_000, 4)],
];

describe('compression, checked against zlib', () => {
  it.each(samples)('%s', (_name, bytes) => {
    expect(Buffer.compare(inflateRawSync(deflateRaw(bytes)), bytes)).toBe(0);
    // Level 0 gives stored blocks, 1 to 9 dynamic tables, strategy 4 the fixed tables.
    for (const options of [{ level: 0 }, { level: 1 }, { level: 9 }, { strategy: 4 }])
      expect(Buffer.compare(inflateRaw(deflateRawSync(bytes, options), bytes.length), bytes)).toBe(
        0,
      );
  });

  it('refuses damaged data and data larger than expected', () => {
    const packed = deflateRawSync(noise(5000, 9));
    expect(() => inflateRaw(packed.subarray(0, 500), 5000)).toThrow(DeflateError);
    expect(() => inflateRaw(packed, 4999)).toThrow(DeflateError);
    expect(() => inflateRaw(Uint8Array.of(0b111), 100)).toThrow(DeflateError);
  });
});

describe('cells', () => {
  it('names columns', () => {
    for (const [index, name] of [
      [0, 'A'],
      [25, 'Z'],
      [26, 'AA'],
      [701, 'ZZ'],
      [702, 'AAA'],
      [16_383, 'XFD'],
    ] as const) {
      expect(columnName(index)).toBe(name);
      expect(columnIndex(name)).toBe(index);
    }
  });
  it('counts days as Excel does', () => {
    expect(dateToSerial(Date.UTC(2025, 10, 3))).toBe(45_964);
    expect(dateToSerial(Date.UTC(1900, 2, 1))).toBe(61);
    expect(serialToDate(45_964.5).toISOString()).toBe('2025-11-03T12:00:00.000Z');
  });
  it('writes characters that XML does not allow in the way Excel does', () => {
    expect(escapeXmlText('a<b>&\u0001')).toBe('a&lt;b&gt;&amp;_x0001_');
    expect(escapeXmlText('_x0041_')).toBe('_x005F_x0041_');
  });
});

it('tells other files from damaged workbooks', () => {
  const problem = (bytes: Uint8Array) => {
    try {
      openWorkbook(bytes);
    } catch (error) {
      if (error instanceof WorkbookError) return error.problem;
      throw error;
    }
    return 'none';
  };
  expect(problem(new Uint8Array())).toBe('not-a-workbook');
  expect(problem(new TextEncoder().encode('a,b\n1,2'))).toBe('not-a-workbook');
  expect(problem(Uint8Array.of(0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1))).toBe('old-format');
});
