/**
 * Says what a pasted text or a dropped file probably is, for the search field of the homepage (ADR-103).
 * Pure functions without a DOM. A guess only decides which tools are offered, never how they work.
 */
import { isLottieText } from './lottie';

export const KINDS = [
  'json',
  'lottie',
  'broken-json',
  'json-lines',
  'xml',
  'yaml',
  'toml',
  'csv',
  'sql',
  'html',
  'css',
  'svg',
  'markdown',
  'jwt',
  'base64',
  'base64-image',
  'base64-pdf',
  'url',
  'timestamp',
  'uuid',
  'cron',
  'curl',
  'color',
  'text',
  'image',
  'gif',
  'heic',
  'pdf',
  'xlsx',
  'video',
  'audio',
] as const;
export type Kind = (typeof KINDS)[number];

const HTML_TAGS =
  'html|head|body|div|span|p|a|ul|ol|li|table|tr|td|th|section|article|main|nav|header|footer|form|input|button|img|br|hr|h[1-6]|script|style|link|meta|title|strong|em|label|select|textarea|iframe|pre|code';
const HTML = new RegExp(`^(<!--[\\s\\S]*?-->\\s*)*<(!doctype html|(${HTML_TAGS})[\\s/>])`, 'i');
const SVG = /^(<\?xml[^>]*\?>\s*)?(<!--[\s\S]*?-->\s*|<!DOCTYPE svg[^>]*>\s*)*<svg[\s>]/i;
const SQL =
  /^(--[^\n]*\n\s*)*(select\b[\s\S]*\bfrom\b|insert\s+into\b|update\s+\S+\s+set\b|delete\s+from\b|(create|alter|drop)\s+(or\s+replace\s+)?(unique\s+)?(table|view|index|database|function|procedure|trigger)\b|with\s+\w+\s+as\s*\()/i;
const CRON =
  /^(@(yearly|annually|monthly|weekly|daily|hourly|reboot)|([\dA-Z*/,?LW#-]+\s+){4,6}[\dA-Z*/,?LW#-]+)$/i;
const COLOR =
  /^(#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})|(rgb|hsl|hwb|lab|lch|oklab|oklch)a?\([^()]+\))$/i;
const UUID = /^\{?[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}\}?$/i;
const ULID = /^[0-7][\dA-HJKMNP-TV-Z]{25}$/;

const parses = (text: string): boolean => {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
};

function isCsv(lines: readonly string[]): boolean {
  const some = lines.slice(0, 20);
  if (some.length < 2) return false;
  return ['\t', ';', ',', '|'].some((mark) => {
    // Marks inside quotes belong to a value.
    const counts = some.map((l) => l.replace(/"[^"]*"/g, '').split(mark).length - 1);
    const [first = 0] = counts;
    if (first === 0 || counts.some((c) => c !== first)) return false;
    // A comma with a space after it is more likely part of a sentence.
    return mark !== ',' || first > 1 || !some.every((l) => l.includes(', '));
  });
}

function isYaml(lines: readonly string[]): boolean {
  const some = lines.filter((l) => !/^\s*#/.test(l)).slice(0, 60);
  const keys = some.filter((l) => /^\s*(- +)?("[^"]+"|'[^']+'|[\w./-]+):(\s|$)/.test(l)).length;
  const items = some.filter((l) => /^\s*- /.test(l) || l.trim() === '---').length;
  return (
    (keys >= 2 || (keys === 1 && items >= 1)) &&
    keys + items >= some.length * 0.9 &&
    keys >= some.length * 0.3
  );
}

function isMarkdown(text: string): boolean {
  const signs = [
    /^#{1,6} \S/m,
    /^```/m,
    /\[[^\]\n]+\]\([^)\s]+\)/,
    /^\s*([-*]|\d+\.) \S/m,
    /\*\*[^*\n]+\*\*/,
    /^\|.+\|\s*\n\|[\s:|-]+\|/m,
    /^> \S/m,
  ].filter((sign) => sign.test(text)).length;
  return signs >= 2 || /^#{1,6} \S.*\n\s*\n/.test(text);
}

function base64Kind(text: string): Kind | null {
  const packed = text.replace(/\s+/g, '');
  if (packed.length < 16 || packed.length % 4 !== 0) return null;
  if (!/^[A-Za-z\d+/]+={0,2}$/.test(packed)) return null;
  // Lines of equal length are how long Base64 is wrapped. Words are not.
  if (
    /\s/.test(text) &&
    text
      .split(/\s+/)
      .slice(0, -1)
      .some((l) => l.length < 60)
  )
    return null;
  if (/^(iVBORw0KGgo|\/9j\/|R0lGOD|UklGR)/.test(packed)) return 'base64-image';
  if (packed.startsWith('JVBERi0')) return 'base64-pdf';
  const isMixed = /[a-z]/.test(packed) && /[A-Z]/.test(packed);
  return isMixed && (packed.endsWith('=') || /[\d+/]/.test(packed)) ? 'base64' : null;
}

/** Null when there is nothing but white space. */
export function detectText(input: string): Kind | null {
  const text = input.replace(/^\uFEFF/, '').trim();
  if (text === '') return null;
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '');

  if (/^(bearer\s+)?ey[\w-]+\.[\w-]+\.[\w-]*$/i.test(text)) return 'jwt';
  if (/^\$?\s*curl(\.exe)?\s/.test(text)) return 'curl';
  if (UUID.test(text) || ULID.test(text)) return 'uuid';
  if (/^-?\d{10}(\d{3}){0,3}$/.test(text)) return 'timestamp';
  if (COLOR.test(text)) return 'color';
  if (lines.length === 1 && CRON.test(text) && /[*?@]/.test(text)) return 'cron';
  if (/^data:image\/[\w.+-]+;base64,/i.test(text)) return 'base64-image';
  if (/^data:application\/pdf;base64,/i.test(text)) return 'base64-pdf';

  if (/^[[{]/.test(text)) {
    if (parses(text)) return isLottieText(text) ? 'lottie' : 'json';
    const records = lines.slice(0, 20);
    if (records.length > 1 && records.every((l) => /^[[{]/.test(l) && parses(l)))
      return 'json-lines';
    if (/^\[\[?[\w."'-]+\]\]?\s*(#.*)?$/.test(lines[0] ?? '') && /^\s*[\w."-]+\s*=/m.test(text))
      return 'toml';
    if (/["'\w]\s*:/.test(text) || text.startsWith('[')) return 'broken-json';
  }
  if (text.startsWith('<')) {
    if (SVG.test(text)) return 'svg';
    if (HTML.test(text)) return 'html';
    if (/^<[?!a-z_]/i.test(text)) return 'xml';
  }
  if (SQL.test(text)) return 'sql';
  if (
    /^[^{}<]*[^{}<\s=)]\s*\{[^{}]*[\w-]+\s*:[^{}]*\}/.test(text) ||
    /^@(media|import|font-face)\b/.test(text)
  )
    return 'css';
  if (!/\s/.test(text) && (/^https?:\/\//i.test(text) || /%[\da-f]{2}/i.test(text))) return 'url';
  const encoded = base64Kind(text);
  if (encoded) return encoded;
  if (isYaml(lines)) return 'yaml';
  if (
    lines.length > 1 &&
    lines.every((l) => /^\s*(#|\[|[\w."-]+\s*=\s*\S)/.test(l)) &&
    /=/.test(text)
  )
    return 'toml';
  if (isMarkdown(text)) return 'markdown';
  if (isCsv(lines)) return 'csv';
  return 'text';
}

const NAMES: Readonly<Record<string, Kind>> = {
  csv: 'csv',
  tsv: 'csv',
  md: 'markdown',
  markdown: 'markdown',
  yaml: 'yaml',
  yml: 'yaml',
  toml: 'toml',
  xml: 'xml',
  html: 'html',
  htm: 'html',
  css: 'css',
  sql: 'sql',
  jsonl: 'json-lines',
  ndjson: 'json-lines',
  txt: 'text',
  log: 'text',
};
const extension = (name: string): string => /\.([a-z\d]+)$/i.exec(name)?.[1]?.toLowerCase() ?? '';

/** The name decides, except where the content says something more exact. */
export function detectTextFile(name: string, text: string): Kind | null {
  const found = detectText(text);
  if (found === null) return null;
  const ending = extension(name);
  if (ending === 'json')
    return ['json', 'lottie', 'json-lines'].includes(found) ? found : 'broken-json';
  if (found === 'svg' || ending === 'txt') return found;
  return NAMES[ending] ?? found;
}

/**
 * From the first bytes. 'read' means that the file holds text, so its content decides. Null means a
 * file that no tool here opens.
 */
export function detectFile(name: string, head: Uint8Array): Kind | 'read' | null {
  const ascii = String.fromCharCode(...head.subarray(0, 64));
  const ending = extension(name);
  const at4 = ascii.slice(4, 12);
  if (ascii.startsWith('%PDF-')) return 'pdf';
  if (ascii.startsWith('GIF8')) return 'gif';
  if (ascii.startsWith('\x89PNG') || ascii.startsWith('\xff\xd8\xff')) return 'image';
  if (ascii.startsWith('RIFF')) {
    if (ascii.slice(8, 12) === 'WEBP') return 'image';
    return ascii.slice(8, 12) === 'WAVE' ? 'audio' : 'video';
  }
  if (ascii.startsWith('BM') && ending === 'bmp') return 'image';
  if (ascii.startsWith('\0\0\x01\0')) return 'image';
  if (at4.startsWith('ftyp')) {
    const brand = at4.slice(4);
    if (/^avi[fs]/.test(brand)) return 'image';
    if (/^(hei[cxms]|hev[cx]|mif1|msf1)/.test(brand)) return 'heic';
    return brand.startsWith('M4A') || ending === 'm4a' ? 'audio' : 'video';
  }
  if (ascii.startsWith('\x1a\x45\xdf\xa3')) return 'video';
  if (/^(ID3|OggS|fLaC)/.test(ascii) || (ending === 'mp3' && head[0] === 0xff)) return 'audio';
  if (ascii.startsWith('PK')) return ending === 'xlsx' || ending === 'xlsm' ? 'xlsx' : null;
  return head.includes(0) ? null : 'read';
}
