/** Reads the cells of an .xlsx workbook (ECMA-376). Formulas give the result Excel saved with them. */
import { columnIndex, serialToDate } from './index';
import { DeflateError, inflateRaw } from './deflate';

export type WorkbookProblem = 'old-format' | 'not-a-workbook' | 'damaged' | 'too-large';
export class WorkbookError extends Error {
  constructor(readonly problem: WorkbookProblem) {
    super(problem);
  }
}

/** Unpacked size of one part. Real sheets of 10 MB stay below it; a "zip bomb" does not. */
const MAX_PART_BYTES = 200 * 1024 * 1024;

function unzip(bytes: Uint8Array): (name: string) => string | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = bytes.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new WorkbookError('not-a-workbook');
  const entries = new Map<string, { at: number; packed: number; method: number }>();
  const decoder = new TextDecoder();
  try {
    let at = view.getUint32(end + 16, true);
    for (let i = view.getUint16(end + 10, true); i > 0; i--) {
      if (view.getUint32(at, true) !== 0x02014b50) throw new WorkbookError('damaged');
      const nameLength = view.getUint16(at + 28, true);
      const name = decoder.decode(bytes.subarray(at + 46, at + 46 + nameLength));
      entries.set(name.toLowerCase(), {
        at: view.getUint32(at + 42, true),
        packed: view.getUint32(at + 20, true),
        method: view.getUint16(at + 10, true),
      });
      at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
    }
    return (name) => {
      const entry = entries.get(name.toLowerCase());
      if (!entry) return null;
      const start =
        entry.at + 30 + view.getUint16(entry.at + 26, true) + view.getUint16(entry.at + 28, true);
      const packed = bytes.subarray(start, start + entry.packed);
      if (entry.method !== 0 && entry.method !== 8) throw new WorkbookError('damaged');
      try {
        return decoder.decode(entry.method === 0 ? packed : inflateRaw(packed, MAX_PART_BYTES));
      } catch (error) {
        if (!(error instanceof DeflateError)) throw error;
        throw new WorkbookError(error.message === 'too large' ? 'too-large' : 'damaged');
      }
    };
  } catch (error) {
    if (error instanceof RangeError) throw new WorkbookError('damaged');
    throw error;
  }
}

const NAMED: Record<string, string> = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
function decodeXml(text: string): string {
  if (!text.includes('&') && !text.includes('_x')) return text;
  return text
    .replace(/&(?:#x([\da-f]{1,6})|#(\d{1,7})|(\w+));/gi, (all, hex, decimal, name) => {
      if (name) return NAMED[name as string] ?? (all as string);
      const code = hex ? Number.parseInt(hex as string, 16) : Number(decimal);
      return code <= 0x10ffff ? String.fromCodePoint(code) : '\ufffd';
    })
    .replace(/_x([\da-f]{4})_/gi, (_, hex: string) =>
      String.fromCharCode(Number.parseInt(hex, 16)),
    );
}

const attribute = (tag: string, name: string): string | undefined => {
  const match = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`).exec(tag);
  return match ? decodeXml(match[1] ?? match[2] ?? '') : undefined;
};
/** Elements may carry a namespace prefix, as in <x:sheet>. */
const tags = (xml: string, name: string) =>
  [...xml.matchAll(new RegExp(`<(?:\\w+:)?${name}(?=[\\s/>])[^>]*>`, 'g'))].map((m) => m[0]);

/** The text of <t> elements, without the reading aids (<rPh>) of Japanese cells. */
function richText(xml: string): string {
  let text = '';
  const plain = xml.includes('rPh')
    ? xml.replace(/<(?:\w+:)?rPh[\s>][^]*?<\/(?:\w+:)?rPh>/g, '')
    : xml;
  for (const m of plain.matchAll(/<(?:\w+:)?t(?:\s[^>]*)?>([^<]*)</g)) text += m[1] ?? '';
  return decodeXml(text);
}

type DateKind = 'date' | 'date-time' | 'time' | 'duration' | null;

/** What a number format shows. Built-in numbers: ECMA-376 part 1, 18.8.30. */
function builtInKind(id: number): DateKind {
  if ((id >= 14 && id <= 17) || (id >= 27 && id <= 31) || (id >= 50 && id <= 58)) return 'date';
  if (id === 22) return 'date-time';
  if ((id >= 18 && id <= 21) || (id >= 32 && id <= 36)) return 'time';
  return id >= 45 && id <= 47 ? 'duration' : null;
}
function formatKind(code: string): DateKind {
  const first = code.split(';')[0] ?? '';
  if (/\[(?:h+|m+|s+)\]/i.test(first)) return 'duration';
  // Quoted and escaped text, colors and conditions say nothing about the kind.
  const bare = first.replace(/"[^"]*"|\\.|_.|\*.|\[[^\]]*\]/g, '').toLowerCase();
  if (/general|[#0?]/.test(bare.replace(/s\.0+/g, 's'))) return null;
  const hasDate = /[yd]/.test(bare) || (/m/.test(bare) && !/[hs]/.test(bare));
  const hasTime = /[hs]/.test(bare);
  return hasDate && hasTime ? 'date-time' : hasDate ? 'date' : hasTime ? 'time' : null;
}

export interface Sheet {
  name: string;
  hidden: boolean;
}

export interface Workbook {
  sheets: Sheet[];
  /** Rows with their cells; empty rows between others are kept. */
  readSheet: (index: number, progress: (done: number, total: number) => void) => string[][];
}

const two = (n: number) => String(n).padStart(2, '0');

function showDate(serial: number, kind: Exclude<DateKind, null>, is1904: boolean): string {
  if (kind === 'duration') {
    const seconds = Math.round(Math.abs(serial) * 86_400);
    const sign = serial < 0 ? '-' : '';
    return `${sign}${two(Math.floor(seconds / 3600))}:${two(Math.floor(seconds / 60) % 60)}:${two(seconds % 60)}`;
  }
  // Before 1 March 1900 Excel's day numbers are one off, because it counts a 29 February 1900.
  const days = is1904 ? serial + 1462 : serial < 60 ? serial + 1 : serial;
  const iso = serialToDate(days).toISOString();
  const time = iso.slice(11, 19);
  if (kind === 'time') return time;
  const date = iso.slice(0, 10);
  return kind === 'date-time' || time !== '00:00:00' ? `${date} ${time}` : date;
}

export function openWorkbook(bytes: Uint8Array): Workbook {
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf) throw new WorkbookError('old-format');
  if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) throw new WorkbookError('not-a-workbook');
  const part = unzip(bytes);
  const main = tags(part('_rels/.rels') ?? '', 'Relationship').find((tag) =>
    /\/officeDocument$/.test(attribute(tag, 'Type') ?? ''),
  );
  const workbookPath = (attribute(main ?? '', 'Target') ?? 'xl/workbook.xml').replace(/^\//, '');
  const workbook = part(workbookPath);
  if (workbook === null) throw new WorkbookError('not-a-workbook');
  const folder = workbookPath.replace(/[^/]*$/, '');
  const resolve = (target: string) => (target.startsWith('/') ? target.slice(1) : folder + target);
  const relations = tags(
    part(`${folder}_rels/${workbookPath.slice(folder.length)}.rels`) ?? '',
    'Relationship',
  ).map((tag) => ({
    id: attribute(tag, 'Id') ?? '',
    type: (attribute(tag, 'Type') ?? '').replace(/^.*\//, ''),
    path: resolve(attribute(tag, 'Target') ?? ''),
  }));
  const ofType = (type: string) => part(relations.find((r) => r.type === type)?.path ?? '') ?? '';
  // Chart sheets and dialogs have no cells.
  const sheets = tags(workbook, 'sheet').flatMap((tag) => {
    const id = attribute(tag, '\\w+:id');
    const relation = relations.find((r) => r.id === id);
    if (relation?.type !== 'worksheet') return [];
    const state = attribute(tag, 'state') ?? 'visible';
    return [
      { name: attribute(tag, 'name') ?? '', hidden: state !== 'visible', path: relation.path },
    ];
  });
  if (sheets.length === 0) throw new WorkbookError('not-a-workbook');
  const is1904 = /^(?:1|true)$/.test(
    attribute(tags(workbook, 'workbookPr')[0] ?? '', 'date1904') ?? '',
  );

  let strings: string[] | null = null;
  let kinds: DateKind[] | null = null;
  const loadStrings = () =>
    [
      ...ofType('sharedStrings').matchAll(
        /<(?:\w+:)?si(?:\s[^>]*)?(?:\/>|>([^]*?)<\/(?:\w+:)?si>)/g,
      ),
    ].map((m) => richText(m[1] ?? ''));
  const loadKinds = () => {
    const styles = ofType('styles');
    const custom = new Map(
      tags(styles, 'numFmt').map((tag) => [
        Number(attribute(tag, 'numFmtId')),
        formatKind(attribute(tag, 'formatCode') ?? ''),
      ]),
    );
    const formats = /<(?:\w+:)?cellXfs[\s>][^]*?<\/(?:\w+:)?cellXfs>/.exec(styles)?.[0] ?? '';
    return tags(formats, 'xf').map((tag) => {
      const id = Number(attribute(tag, 'numFmtId') ?? 0);
      return custom.get(id) ?? builtInKind(id);
    });
  };

  return {
    sheets: sheets.map(({ name, hidden }) => ({ name, hidden })),
    readSheet(index, progress) {
      const xml = part(sheets[index]?.path ?? '');
      if (xml === null) throw new WorkbookError('damaged');
      strings ??= loadStrings();
      kinds ??= loadKinds();
      const rows: string[][] = [];
      let row: string[] = [];
      let rowNumber = 0;
      let column = 0;
      let seen = 0;
      const token =
        /<(?:\w+:)?(row|c)(\s[^>]*?)?(\/)?>(?:((?:(?!<\/?(?:\w+:)?(?:row|c)[\s>])[^])*?)<\/(?:\w+:)?c>)?/g;
      for (let m = token.exec(xml); m; m = token.exec(xml)) {
        const [, kind, attributes = '', , content = ''] = m;
        if (++seen % 20_000 === 0) progress(m.index, xml.length);
        if (kind === 'row') {
          const number = Number(/\sr="(\d+)"/.exec(attributes)?.[1] ?? rowNumber + 1);
          if (!(number > rowNumber) || number > 1_048_576) throw new WorkbookError('damaged');
          rowNumber = number;
          row = [];
          rows[rowNumber - 1] = row;
          column = 0;
          continue;
        }
        const ref = /\sr="([A-Z]{1,3})\d+"/.exec(attributes)?.[1];
        if (ref) column = columnIndex(ref);
        const type = /\st="(\w+)"/.exec(attributes)?.[1] ?? 'n';
        const raw = decodeXml(/<(?:\w+:)?v(?:\s[^>]*)?>([^<]*)</.exec(content)?.[1] ?? '');
        let text = raw;
        if (type === 's') text = raw === '' ? '' : (strings[Number(raw)] ?? '');
        else if (type === 'inlineStr') text = richText(content);
        else if (type === 'b') text = raw === '1' ? 'TRUE' : 'FALSE';
        else if (type === 'n' && raw !== '') {
          const value = Number(raw);
          const date = kinds[Number(/\ss="(\d+)"/.exec(attributes)?.[1] ?? 0)] ?? null;
          // 0.1 is stored as 0.10000000000000001; the shortest form is what Excel shows.
          if (Number.isFinite(value))
            text =
              date && value > -1e6 && value < 2_958_466
                ? showDate(value, date, is1904)
                : String(value);
        }
        row[column++] = text;
      }
      for (let i = 0; i < rows.length; i++) rows[i] ??= [];
      return rows;
    },
  };
}
