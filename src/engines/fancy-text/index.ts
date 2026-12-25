import type { Engine, EngineResult } from '../../workspace/contracts';

export const FANCY_CODES = ['FANCY_EMPTY_INPUT', 'FANCY_TOO_LONG'] as const;
type Code = (typeof FANCY_CODES)[number];
export const MAX_CHARS = 2000;

export interface FancyData {
  rows: { id: string; label: string; value: string }[];
}

/**
 * Letters of the Mathematical Alphanumeric Symbols block start at these points. A few letters were
 * encoded earlier elsewhere, so their place in the block is empty (Unicode 16, chapter 22.2).
 */
const HOLES: Record<number, number> = {
  0x1d455: 0x210e,
  0x1d49d: 0x212c,
  0x1d4a0: 0x2130,
  0x1d4a1: 0x2131,
  0x1d4a3: 0x210b,
  0x1d4a4: 0x2110,
  0x1d4a7: 0x2112,
  0x1d4a8: 0x2133,
  0x1d4ad: 0x211b,
  0x1d4ba: 0x212f,
  0x1d4bc: 0x210a,
  0x1d4c4: 0x2134,
  0x1d506: 0x212d,
  0x1d50b: 0x210c,
  0x1d50c: 0x2111,
  0x1d515: 0x211c,
  0x1d51d: 0x2128,
  0x1d53a: 0x2102,
  0x1d53f: 0x210d,
  0x1d545: 0x2115,
  0x1d547: 0x2119,
  0x1d548: 0x211a,
  0x1d549: 0x211d,
  0x1d551: 0x2124,
};

interface Style {
  id: string;
  label: string;
  upper?: number;
  lower?: number;
  digit?: number;
}

const BLOCKS: readonly Style[] = [
  { id: 'bold', label: 'Bold', upper: 0x1d400, lower: 0x1d41a, digit: 0x1d7ce },
  { id: 'italic', label: 'Italic', upper: 0x1d434, lower: 0x1d44e },
  { id: 'bold-italic', label: 'Bold italic', upper: 0x1d468, lower: 0x1d482 },
  { id: 'script', label: 'Script', upper: 0x1d49c, lower: 0x1d4b6 },
  { id: 'bold-script', label: 'Bold script', upper: 0x1d4d0, lower: 0x1d4ea },
  { id: 'fraktur', label: 'Fraktur', upper: 0x1d504, lower: 0x1d51e },
  { id: 'double', label: 'Double struck', upper: 0x1d538, lower: 0x1d552, digit: 0x1d7d8 },
  { id: 'sans', label: 'Sans serif', upper: 0x1d5a0, lower: 0x1d5ba, digit: 0x1d7e2 },
  { id: 'sans-bold', label: 'Sans bold', upper: 0x1d5d4, lower: 0x1d5ee, digit: 0x1d7ec },
  { id: 'mono', label: 'Monospace', upper: 0x1d670, lower: 0x1d68a, digit: 0x1d7f6 },
  { id: 'wide', label: 'Wide', upper: 0xff21, lower: 0xff41, digit: 0xff10 },
  { id: 'circled', label: 'Circled', upper: 0x24b6, lower: 0x24d0 },
];

const SMALL_CAPS = 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ';
const UPSIDE: Record<string, string> = Object.fromEntries(
  [
    ['abcdefghijklmnopqrstuvwxyz', 'ɐqɔpǝɟƃɥᴉɾʞlɯuodbɹsʇnʌʍxʎz'],
    ['ABCDEFGHIJKLMNOPQRSTUVWXYZ', '∀ᗺƆᗡƎℲ⅁HIſʞ˥WNOԀꝹᴚS⊥∩ΛMX⅄Z'],
    ['1234567890.,!?()[]{}\'"_', "ƖᄅƐㄣϛ9ㄥ860˙'¡¿)(][}{,„‾"],
  ].flatMap(([from, to]) => {
    const out = Array.from(to ?? '');
    return Array.from(from ?? '').map((c, i) => [c, out[i] ?? c]);
  }),
);

function inBlock(style: Style, char: string): string {
  const code = char.codePointAt(0) ?? 0;
  const at = (start: number | undefined, first: number, size: number) =>
    start !== undefined && code >= first && code < first + size ? start + code - first : undefined;
  const point = at(style.upper, 65, 26) ?? at(style.lower, 97, 26) ?? at(style.digit, 48, 10);
  return point === undefined ? char : String.fromCodePoint(HOLES[point] ?? point);
}

export const engine: Engine = (input): EngineResult => {
  const fail = (code: Code, message: string): EngineResult => ({
    ok: false,
    diagnostics: [{ severity: 'error', code, message, line: 1, column: 1, offset: 0 }],
  });
  if (input.trim() === '') return fail('FANCY_EMPTY_INPUT', 'Type some text.');
  if (input.length > MAX_CHARS)
    return fail('FANCY_TOO_LONG', `Use ${MAX_CHARS.toLocaleString('en-US')} characters or fewer.`);
  const chars = Array.from(input);
  const map = (change: (c: string) => string) => chars.map(change).join('');
  const rows = [
    ...BLOCKS.map((s) => ({ id: s.id, label: s.label, value: map((c) => inBlock(s, c)) })),
    {
      id: 'small-caps',
      label: 'Small capitals',
      value: map((c) => (/[a-z]/.test(c) ? (SMALL_CAPS[c.charCodeAt(0) - 97] ?? c) : c)),
    },
    { id: 'underline', label: 'Underlined', value: map((c) => (c === '\n' ? c : `${c}\u0332`)) },
    {
      id: 'strike',
      label: 'Struck through',
      value: map((c) => (c === '\n' ? c : `${c}\u0336`)),
    },
    {
      id: 'upside',
      label: 'Upside down',
      value: chars
        .map((c) => UPSIDE[c] ?? c)
        .reverse()
        .join(''),
    },
  ];
  return {
    ok: true,
    output: rows.map((r) => `${r.label}: ${r.value}`).join('\n'),
    data: { rows } satisfies FancyData,
    diagnostics: [],
  };
};
