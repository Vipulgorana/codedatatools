import type { Engine, EngineResult } from '../../workspace/contracts';

export const RATIO_CODES = ['RATIO_EMPTY_INPUT', 'RATIO_INVALID_SIZE'] as const;
type Code = (typeof RATIO_CODES)[number];

export interface RatioData {
  rows: { id: string; label: string; value: string }[];
}

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
const tidy = (n: number) => String(Math.round(n * 100) / 100);
const COMMON = [
  [1, 1],
  [5, 4],
  [4, 3],
  [3, 2],
  [16, 10],
  [16, 9],
  [21, 9],
  [2, 3],
  [3, 4],
  [4, 5],
  [9, 16],
] as const;

/** Input: a size such as `1920x1080`, optionally followed by `width 1280` or `height 720`. */
export const engine: Engine = (input): EngineResult => {
  const fail = (code: Code, message: string): EngineResult => ({
    ok: false,
    diagnostics: [{ severity: 'error', code, message, line: 1, column: 1, offset: 0 }],
  });
  const text = input.trim();
  if (text === '') return fail('RATIO_EMPTY_INPUT', 'Enter a size, such as 1920x1080.');
  const match =
    /^(\d+(?:\.\d+)?)\s*[x×:*]\s*(\d+(?:\.\d+)?)(?:\s+(width|height)\s+(\d+(?:\.\d+)?))?$/i.exec(
      text,
    );
  const width = Number(match?.[1]);
  const height = Number(match?.[2]);
  const wanted = match?.[4] ? Number(match[4]) : undefined;
  const usable = (n: number) => n > 0 && n <= 1_000_000;
  if (!match || !usable(width) || !usable(height) || (wanted !== undefined && !usable(wanted)))
    return fail('RATIO_INVALID_SIZE', 'Write two numbers above 0, such as 1920x1080.');
  // Decimals are scaled away, so 2.5x1 is 5:2.
  const w = Math.round(width * 10_000);
  const h = Math.round(height * 10_000);
  const g = gcd(w, h) || 1;
  const near = COMMON.find(([a, b]) => Math.abs(width / height / (a / b) - 1) < 0.02);
  const rows = [
    { id: 'ratio', label: 'Aspect ratio', value: `${w / g}:${h / g}` },
    { id: 'decimal', label: 'Width divided by height', value: tidy(width / height) },
    ...(near && `${near[0]}:${near[1]}` !== `${w / g}:${h / g}`
      ? [{ id: 'near', label: 'Close to', value: `${near[0]}:${near[1]}` }]
      : []),
  ];
  if (wanted !== undefined) {
    const byWidth = (match[3] ?? '').toLowerCase() === 'width';
    const exact = byWidth ? (wanted * height) / width : (wanted * width) / height;
    rows.push({
      id: 'scaled',
      label: 'New size',
      value: byWidth ? `${tidy(wanted)} × ${tidy(exact)}` : `${tidy(exact)} × ${tidy(wanted)}`,
    });
    if (!Number.isInteger(exact))
      rows.push({
        id: 'whole',
        label: 'In whole pixels',
        value: byWidth
          ? `${Math.round(wanted)} × ${Math.round(exact)}`
          : `${Math.round(exact)} × ${Math.round(wanted)}`,
      });
  }
  return {
    ok: true,
    output: rows.map((r) => `${r.label}: ${r.value}`).join('\n'),
    data: { rows } satisfies RatioData,
    diagnostics: [],
  };
};
