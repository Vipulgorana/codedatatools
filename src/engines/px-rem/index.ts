import type { Engine, EngineResult } from '../../workspace/contracts';

export const PX_REM_CODES = ['PX_EMPTY_INPUT', 'PX_INVALID_VALUE', 'PX_INVALID_ROOT'] as const;
export const DEFAULT_ROOT = 16;

export interface PxRemOptions {
  /** Font size of the html element in pixels. */
  root?: number;
}
export interface PxRemRow {
  id: string;
  label: string;
  value: string;
}
export interface PxRemData {
  /** One entry per value that was entered. */
  results: { input: string; px: number; rows: PxRemRow[]; error?: string }[];
}

/** At most four decimals, without zeros at the end. */
export const tidy = (n: number) => String(Math.round(n * 10_000) / 10_000);

const VALUE = /^([-+]?(?:\d+\.?\d*|\.\d+))\s*(px|rem|em|pt|%)?$/i;

function toPx(text: string, root: number): number | null {
  const match = VALUE.exec(text.trim());
  if (!match) return null;
  const n = Number(match[1]);
  if (!Number.isFinite(n) || Math.abs(n) > 1e6) return null;
  switch (match[2]?.toLowerCase()) {
    case 'rem':
    case 'em':
      return n * root;
    case 'pt':
      return (n * 96) / 72;
    case '%':
      return (n * root) / 100;
    default:
      return n;
  }
}

const rowsFor = (px: number, root: number): PxRemRow[] => [
  { id: 'rem', label: 'Rem', value: `${tidy(px / root)}rem` },
  { id: 'px', label: 'Pixels', value: `${tidy(px)}px` },
  { id: 'percent', label: 'Percent of the root size', value: `${tidy((px / root) * 100)}%` },
  { id: 'pt', label: 'Points (print)', value: `${tidy((px * 72) / 96)}pt` },
  { id: 'tailwind', label: 'Tailwind CSS spacing', value: tidy(px / root / 0.25) },
];

export const engine: Engine<PxRemOptions | undefined> = (input, options): EngineResult => {
  const fail = (code: (typeof PX_REM_CODES)[number], message: string): EngineResult => ({
    ok: false,
    diagnostics: [{ severity: 'error', code, message, line: 1, column: 1, offset: 0 }],
  });
  // An example on the page may name the root size: value=1.25rem root=10
  const example = options ? null : /^value=(.*) root=([\d.]+)$/.exec(input);
  const root = options?.root ?? Number(example?.[2] ?? DEFAULT_ROOT);
  if (!(root >= 1 && root <= 200))
    return fail('PX_INVALID_ROOT', 'The root font size goes from 1 to 200 pixels.');
  const values = (example?.[1] ?? input)
    .split(/[\n;,]+|\s+(?=[-+.\d])/)
    .map((v) => v.trim())
    .filter(Boolean)
    .slice(0, 1000);
  if (values.length === 0) return fail('PX_EMPTY_INPUT', 'Enter a size, such as 24px or 1.5rem.');
  const results = values.map((text) => {
    const px = toPx(text, root);
    return px === null
      ? {
          input: text,
          px: 0,
          rows: [],
          error: `"${text.slice(0, 40)}" is not a size. Use px, rem, em, pt or %, as in 24px.`,
        }
      : { input: text, px, rows: rowsFor(px, root) };
  });
  const [only] = results;
  if (results.length === 1 && only?.error) return fail('PX_INVALID_VALUE', only.error);
  const data: PxRemData = { results };
  return {
    ok: true,
    output:
      results.length === 1
        ? rowsFor(only?.px ?? 0, root)
            .map((row) => `${row.label}: ${row.value}`)
            .join('\n')
        : results
            .map((r) => (r.error ? r.error : `${tidy(r.px)}px = ${tidy(r.px / root)}rem`))
            .join('\n'),
    data,
    diagnostics: [],
  };
};
