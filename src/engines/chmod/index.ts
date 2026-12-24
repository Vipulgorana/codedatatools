/** Unix file modes: 755, rwxr-xr-x and u=rwx,go=rx are three spellings of the same twelve bits. */
import type { Engine, EngineResult } from '../../workspace/contracts';

export const CHMOD_CODES = [
  'CHMOD_EMPTY_INPUT',
  'CHMOD_INVALID_MODE',
  'CHMOD_RELATIVE_MODE',
] as const;

export interface ChmodRow {
  id: string;
  label: string;
  value: string;
}
export interface ChmodData {
  mode: number;
  rows: ChmodRow[];
  notes: string[];
}

export const CLASSES = [
  { id: 'owner', label: 'Owner', letter: 'u', shift: 6 },
  { id: 'group', label: 'Group', letter: 'g', shift: 3 },
  { id: 'others', label: 'Others', letter: 'o', shift: 0 },
] as const;
export const RIGHTS = [
  { id: 'read', label: 'Read', letter: 'r', bit: 4 },
  { id: 'write', label: 'Write', letter: 'w', bit: 2 },
  { id: 'execute', label: 'Execute', letter: 'x', bit: 1 },
] as const;
export const SPECIALS = [
  { id: 'setuid', label: 'Set user ID', bit: 0o4000 },
  { id: 'setgid', label: 'Set group ID', bit: 0o2000 },
  { id: 'sticky', label: 'Sticky bit', bit: 0o1000 },
] as const;

class ChmodError extends Error {
  constructor(
    readonly code: (typeof CHMOD_CODES)[number],
    message: string,
  ) {
    super(message);
  }
}

/** As `ls -l` prints it, without the first letter for the type of file. */
export function toLetters(mode: number): string {
  return CLASSES.map(({ shift }, i) => {
    const bits = (mode >> shift) & 7;
    const special = (mode & (0o4000 >> i)) !== 0;
    const mark = i === 2 ? 't' : 's';
    const last = special ? (bits & 1 ? mark : mark.toUpperCase()) : bits & 1 ? 'x' : '-';
    return `${bits & 4 ? 'r' : '-'}${bits & 2 ? 'w' : '-'}${last}`;
  }).join('');
}

export const toOctal = (mode: number) => mode.toString(8).padStart(mode > 0o777 ? 4 : 3, '0');

function parseLetters(text: string): number {
  let mode = 0;
  CLASSES.forEach(({ shift }, i) => {
    const [r, w, x] = text.slice(i * 3, i * 3 + 3);
    if (r === 'r') mode |= 4 << shift;
    if (w === 'w') mode |= 2 << shift;
    if (x !== '-' && x === x?.toLowerCase()) mode |= 1 << shift;
    if (/[st]/i.test(x ?? '')) mode |= 0o4000 >> i;
  });
  return mode;
}

/** u=rwx,g=rx,o= as chmod reads it, starting from a file without any permission. */
function parseClauses(text: string): number {
  let mode = 0;
  for (const clause of text.split(',')) {
    const [who = '', rights = ''] = clause.split('=');
    const all = who === '' || who.includes('a');
    CLASSES.forEach(({ letter, shift }, i) => {
      if (!all && !who.includes(letter)) return;
      let bits = 0;
      for (const right of RIGHTS) if (rights.includes(right.letter)) bits |= right.bit;
      mode = (mode & ~(7 << shift)) | (bits << shift);
      if (rights.includes('s') && i < 2) mode |= 0o4000 >> i;
    });
    if (rights.includes('t') && (all || who.includes('o'))) mode |= 0o1000;
  }
  return mode;
}

export function parseMode(input: string): number {
  const text =
    input
      .trim()
      .replace(/^chmod\s+(?:-R\s+)?/, '')
      .split(/\s/)[0] ?? '';
  if (text === '')
    throw new ChmodError('CHMOD_EMPTY_INPUT', 'Enter a mode such as 755 or rwxr-xr-x.');
  if (/^[0-7]{1,4}$/.test(text)) return Number.parseInt(text, 8);
  const letters = /^[-dlbcps]?((?:[r-][w-][xsS-]){2}[r-][w-][xtT-])[.+@]?$/.exec(text)?.[1];
  if (letters) return parseLetters(letters);
  if (/^[ugoa]*=[rwxst]*(?:,[ugoa]*=[rwxst]*)*$/.test(text)) return parseClauses(text);
  if (/^[ugoa]*[-+=][rwxXst]*(?:,[ugoa]*[-+=][rwxXst]*)*$/.test(text))
    throw new ChmodError(
      'CHMOD_RELATIVE_MODE',
      `"${text.slice(0, 40)}" changes permissions that a file already has, so the result depends on the file. Use = instead of + or -, as in u=rwx,go=rx.`,
    );
  throw new ChmodError(
    'CHMOD_INVALID_MODE',
    /^\d+$/.test(text)
      ? `"${text.slice(0, 40)}" is not a mode. Each digit goes from 0 to 7, and there are three or four of them.`
      : `"${text.slice(0, 40)}" is not a mode. Write it as 755, rwxr-xr-x or u=rwx,go=rx.`,
  );
}

/** The shortest usual form: classes with the same rights are written together. */
function toClauses(mode: number): string {
  const groups = new Map<string, string>();
  CLASSES.forEach(({ letter, shift }, i) => {
    const bits = (mode >> shift) & 7;
    const rights =
      RIGHTS.filter((r) => bits & r.bit)
        .map((r) => r.letter)
        .join('') + (mode & (0o4000 >> i) ? (i === 2 ? 't' : 's') : '');
    groups.set(rights, (groups.get(rights) ?? '') + letter);
  });
  return [...groups].map(([rights, who]) => `${who === 'ugo' ? 'a' : who}=${rights}`).join(',');
}

function inWords(bits: number): string {
  const names = RIGHTS.filter((r) => bits & r.bit).map((r) => r.label.toLowerCase());
  if (names.length === 0) return 'nothing';
  return names.length === 1
    ? (names[0] ?? '')
    : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

export function describeMode(mode: number): ChmodData {
  const octal = toOctal(mode);
  const notes: string[] = [];
  if ((mode & 0o002) !== 0 && !(mode & 0o1000))
    notes.push(
      'Every user on this machine can change the file. For a folder, they can also delete what is in it.',
    );
  if (mode & 0o4000)
    notes.push(
      'With the set user ID bit, a program runs with the rights of its owner. Linux ignores the bit on scripts.',
    );
  if (mode & 0o2000)
    notes.push('In a folder, the set group ID bit gives new files the group of the folder.');
  if (mode & 0o1000)
    notes.push(
      'In a folder with the sticky bit, only the owner of a file can delete it, as in /tmp.',
    );
  return {
    mode,
    notes,
    rows: [
      { id: 'octal', label: 'Number', value: octal },
      { id: 'letters', label: 'Letters', value: toLetters(mode) },
      ...CLASSES.map(({ id, label, shift }) => ({
        id,
        label,
        value: inWords((mode >> shift) & 7),
      })),
      { id: 'command', label: 'Command', value: `chmod ${octal} file` },
      { id: 'symbolic', label: 'Same, with letters', value: `chmod ${toClauses(mode)} file` },
      ...(mode > 0o777 || !(mode & 0o100)
        ? []
        : [
            {
              id: 'umask',
              label: 'umask for new folders',
              value: (0o777 & ~mode).toString(8).padStart(3, '0'),
            },
          ]),
    ],
  };
}

export const engine: Engine = (input): EngineResult => {
  try {
    const data = describeMode(parseMode(input));
    return {
      ok: true,
      output: data.rows.map((row) => `${row.label}: ${row.value}`).join('\n'),
      data,
      diagnostics: [],
    };
  } catch (error) {
    if (!(error instanceof ChmodError)) throw error;
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: error.code,
          message: error.message,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }
};
