import { Text } from '@codemirror/state';
import { describe, expect, it } from 'vitest';
import { foldRange } from '../../src/islands/workspace/editor-folding';

/** The document as it looks with a fold on one line. */
function folded(source: string, line: number): string | null {
  const range = foldRange(Text.of(source.split('\n')), line);
  return range && `${source.slice(0, range.from)}…${source.slice(range.to)}`;
}

describe('folding by indentation', () => {
  it('keeps the closing bracket or tag in view', () => {
    const json = '{\n  "a": [\n    1,\n    2\n  ],\n  "b": 3\n}';
    expect(folded(json, 1)).toBe('{…}');
    expect(folded(json, 2)).toBe('{\n  "a": […],\n  "b": 3\n}');
    expect(folded(json, 3)).toBeNull();
    expect(folded(json, 7)).toBeNull();
    expect(folded('<a>\n  <b/>\n</a>', 1)).toBe('<a>…</a>');
  });

  it('folds languages without closing brackets up to the last deeper line', () => {
    const yaml = 'one:\n  a: 1\n\n  b: 2\n\ntwo:\n  c: 3';
    expect(folded(yaml, 1)).toBe('one:…\n\ntwo:\n  c: 3');
    expect(folded(yaml, 6)).toBe('one:\n  a: 1\n\n  b: 2\n\ntwo:…');
    expect(folded(yaml, 3)).toBeNull();
  });
});
