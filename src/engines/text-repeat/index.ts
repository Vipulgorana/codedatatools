import type { Engine, EngineResult } from '../../workspace/contracts';

export const REPEAT_CODES = [
  'REPEAT_EMPTY_INPUT',
  'REPEAT_INVALID_COUNT',
  'REPEAT_TOO_LARGE',
] as const;
type Code = (typeof REPEAT_CODES)[number];
export const MAX_OUTPUT = 1_000_000;
export const SEPARATORS = { none: '', space: ' ', line: '\n', comma: ', ' } as const;

export interface RepeatOptions {
  times?: number;
  separator?: keyof typeof SEPARATORS;
}

/** Without options the input is `text x 3`, which repeats on lines of their own. */
export const engine: Engine<RepeatOptions | undefined> = (input, options): EngineResult => {
  const fail = (code: Code, message: string): EngineResult => ({
    ok: false,
    diagnostics: [{ severity: 'error', code, message, line: 1, column: 1, offset: 0 }],
  });
  const short = options?.times === undefined ? /^([\s\S]*?)\s+x\s*(\d+)$/i.exec(input) : null;
  const text = short?.[1] ?? input;
  const times = short ? Number(short[2]) : (options?.times ?? 2);
  if (text === '') return fail('REPEAT_EMPTY_INPUT', 'Type the text to repeat.');
  if (!Number.isInteger(times) || times < 1 || times > 100_000)
    return fail('REPEAT_INVALID_COUNT', 'Repeat 1 to 100,000 times.');
  const separator = SEPARATORS[options?.separator ?? 'line'];
  if ((text.length + separator.length) * times > MAX_OUTPUT)
    return fail(
      'REPEAT_TOO_LARGE',
      'The result would pass 1,000,000 characters. Use a shorter text or fewer repeats.',
    );
  return {
    ok: true,
    output: Array<string>(times).fill(text).join(separator),
    diagnostics: [],
  };
};
