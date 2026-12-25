import type { Engine, EngineResult } from '../../workspace/contracts';

export const MERMAID_CODES = ['MERMAID_EMPTY', 'MERMAID_TOO_LARGE'] as const;
export const MAX_CHARS = 20_000;

/** Checks the size of a diagram's text. Its syntax is checked by Mermaid when it is drawn. */
export const engine: Engine = (input): EngineResult => {
  const fail = (code: (typeof MERMAID_CODES)[number], message: string): EngineResult => ({
    ok: false,
    diagnostics: [{ severity: 'error', code, message, line: 1, column: 1, offset: 0 }],
  });
  if (input.trim() === '') return fail('MERMAID_EMPTY', 'Type the text of a diagram.');
  if (input.length > MAX_CHARS) return fail('MERMAID_TOO_LARGE', 'Use 20,000 characters or fewer.');
  return { ok: true, output: input, diagnostics: [] };
};
