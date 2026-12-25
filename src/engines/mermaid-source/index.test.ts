import { describe, expect, it } from 'vitest';
import { engine, MAX_CHARS } from './index';

const code = (input: string) =>
  engine(input, undefined, { progress: () => undefined }).diagnostics[0]?.code;

describe('mermaid source', () => {
  it('limits the text', () => {
    expect(code('graph TD; A-->B')).toBeUndefined();
    expect(code('  ')).toBe('MERMAID_EMPTY');
    expect(code('a'.repeat(MAX_CHARS + 1))).toBe('MERMAID_TOO_LARGE');
  });
});
