import { describe, expect, it } from 'vitest';
import { engine } from './index';
import { inflateRaw } from '../xlsx-shared/deflate';

const ctx = { progress: () => undefined };

/** The files of a ZIP, from its local headers. */
function unzip(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset);
  const files: Record<string, string> = {};
  let at = 0;
  while (view.getUint32(at, true) === 0x04034b50) {
    const packed = view.getUint32(at + 18, true);
    const length = view.getUint16(at + 26, true);
    const name = new TextDecoder().decode(bytes.slice(at + 30, at + 30 + length));
    const data = bytes.slice(at + 30 + length, at + 30 + length + packed);
    files[name] = new TextDecoder().decode(inflateRaw(data, 1e6));
    at += 30 + length + packed;
  }
  return files;
}
const zip = (input: string, rows: string, hasHeader = true) =>
  unzip((engine(input, { rows, hasHeader }, ctx).data as { bytes: Uint8Array }).bytes);

describe('csv-split', () => {
  it('cuts between records and repeats the header', () => {
    expect(zip('id,n\n1,"a\nb"\n2,c\n3,d\n', '2')).toEqual({
      'part-1.csv': 'id,n\n1,"a\nb"\n2,c\n',
      'part-2.csv': 'id,n\n3,d\n',
    });
  });
  it('keeps CRLF and works without a header', () => {
    expect(zip('1\r\n2\r\n', '1', false)).toEqual({
      'part-1.csv': '1\r\n',
      'part-2.csv': '2\r\n',
    });
  });
  it('refuses a bad size, too many parts and an open quote', () => {
    expect(engine('a\n1', { rows: '0' }, ctx).diagnostics[0]?.code).toBe('SPLIT_BAD_SIZE');
    expect(engine('a\n' + '1\n'.repeat(1001), { rows: '1' }, ctx).diagnostics[0]?.code).toBe(
      'SPLIT_TOO_MANY_PARTS',
    );
    expect(engine('a\n"1', {}, ctx).diagnostics[0]?.code).toBe('CSV_UNTERMINATED_QUOTE');
  });
});
