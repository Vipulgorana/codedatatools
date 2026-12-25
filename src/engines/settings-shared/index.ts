/** What the examples of tools with settings have in common. */
import type { EngineResult } from '../../workspace/contracts';

export const problem = (code: string, message: string): EngineResult => ({
  ok: false,
  diagnostics: [{ severity: 'error', code, message, line: 1, column: 1, offset: 0 }],
});
export const answer = (...lines: string[]): EngineResult => ({
  ok: true,
  output: lines.join('\n'),
  diagnostics: [],
});

/** Settings in the examples: one `name=value` per line, because values can hold spaces. */
export function readSettings(input: string): Record<string, string> {
  return Object.fromEntries(
    input
      .split('\n')
      .map((line) => line.split('='))
      .filter((pair) => pair.length > 1)
      .map(([name = '', ...value]) => [name.trim(), value.join('=').trim()]),
  );
}

export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count.toLocaleString('en-US')} ${count === 1 ? one : many}`;
