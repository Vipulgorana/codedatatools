/** Characters that show nothing, or look like an ordinary space. */

export interface HiddenKind {
  name: string;
  /** What to put in its place. */
  replacement: '' | ' ' | '\n';
}

const SPACES: Record<number, string> = {
  0x00a0: 'No-break space',
  0x1680: 'Ogham space mark',
  0x2000: 'En quad',
  0x2001: 'Em quad',
  0x2002: 'En space',
  0x2003: 'Em space',
  0x2004: 'Three-per-em space',
  0x2005: 'Four-per-em space',
  0x2006: 'Six-per-em space',
  0x2007: 'Figure space',
  0x2008: 'Punctuation space',
  0x2009: 'Thin space',
  0x200a: 'Hair space',
  0x202f: 'Narrow no-break space',
  0x205f: 'Medium mathematical space',
  0x2800: 'Braille blank',
  0x3000: 'Ideographic space',
};
const LINES: Record<number, string> = {
  0x0085: 'Next line',
  0x2028: 'Line separator',
  0x2029: 'Paragraph separator',
};
const NOTHING: Record<number, string> = {
  0x00ad: 'Soft hyphen',
  0x034f: 'Combining grapheme joiner',
  0x061c: 'Arabic letter mark',
  0x115f: 'Hangul choseong filler',
  0x1160: 'Hangul jungseong filler',
  0x180e: 'Mongolian vowel separator',
  0x200b: 'Zero width space',
  0x200c: 'Zero width non-joiner',
  0x200d: 'Zero width joiner',
  0x200e: 'Left-to-right mark',
  0x200f: 'Right-to-left mark',
  0x202a: 'Left-to-right embedding',
  0x202b: 'Right-to-left embedding',
  0x202c: 'Pop directional formatting',
  0x202d: 'Left-to-right override',
  0x202e: 'Right-to-left override',
  0x2060: 'Word joiner',
  0x2061: 'Function application',
  0x2062: 'Invisible times',
  0x2063: 'Invisible separator',
  0x2064: 'Invisible plus',
  0x2066: 'Left-to-right isolate',
  0x2067: 'Right-to-left isolate',
  0x2068: 'First strong isolate',
  0x2069: 'Pop directional isolate',
  0x3164: 'Hangul filler',
  0xfeff: 'Zero width no-break space (byte order mark)',
  0xffa0: 'Halfwidth Hangul filler',
};

export function hiddenKind(code: number): HiddenKind | null {
  if (code === 9 || code === 10 || code === 13) return null;
  const space = SPACES[code];
  if (space) return { name: space, replacement: ' ' };
  const line = LINES[code];
  if (line) return { name: line, replacement: '\n' };
  const nothing = NOTHING[code];
  if (nothing) return { name: nothing, replacement: '' };
  if (code < 32 || (code >= 0x7f && code <= 0x9f))
    return { name: 'Control character', replacement: '' };
  if (code >= 0x206a && code <= 0x206f)
    return { name: 'Outdated formatting character', replacement: '' };
  if ((code >= 0xfe00 && code <= 0xfe0f) || (code >= 0xe0100 && code <= 0xe01ef))
    return { name: 'Variation selector', replacement: '' };
  if (code >= 0xe0000 && code <= 0xe007f) return { name: 'Tag character', replacement: '' };
  if (code >= 0xfff9 && code <= 0xfffb) return { name: 'Annotation mark', replacement: '' };
  return null;
}

export const codePointLabel = (code: number) =>
  `U+${code.toString(16).toUpperCase().padStart(4, '0')}`;
