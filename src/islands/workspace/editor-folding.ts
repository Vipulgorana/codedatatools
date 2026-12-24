/**
 * Folds sections by their indentation, which works for every formatted language and does not wait
 * for a syntax tree (ADR-070). The folded text stays in the document.
 */
import { codeFolding, foldGutter, foldKeymap, foldService } from '@codemirror/language';
import type { EditorState, Extension, Text } from '@codemirror/state';
import { keymap } from '@codemirror/view';

const indentOf = (line: string) => /^[ \t]*/.exec(line)?.[0].length ?? 0;
const isBlank = (line: string) => line.trim() === '';

/** Ends found so far. A document never changes, so they stay valid for as long as it is used. */
const known = new WeakMap<Text, Map<number, { from: number; to: number } | null>>();

/** What a fold on this line hides: the deeper lines below it, up to a closing bracket or tag. */
export function foldRange(doc: Text, lineNumber: number): { from: number; to: number } | null {
  let ranges = known.get(doc);
  if (!ranges) known.set(doc, (ranges = new Map()));
  const before = ranges.get(lineNumber);
  if (before !== undefined) return before;

  const start = doc.line(lineNumber);
  let result: { from: number; to: number } | null = null;
  if (lineNumber < doc.lines && !isBlank(start.text)) {
    const indent = indentOf(start.text);
    let at = start.to + 1;
    let end = start.to;
    const lines = doc.iterLines(lineNumber + 1);
    for (const text of lines) {
      if (!isBlank(text)) {
        const depth = indentOf(text);
        if (depth <= indent) {
          // Only the bracket stays in view, on the line of the fold: { … }
          if (end > start.to && depth === indent && /^\s*(?:[}\])]|<\/)/.test(text))
            end = at + depth;
          break;
        }
        end = at + text.length;
      }
      at += text.length + 1;
    }
    if (end > start.to) result = { from: start.to, to: end };
  }
  ranges.set(lineNumber, result);
  return result;
}

export const folding: Extension = [
  foldService.of((state: EditorState, lineStart: number) =>
    foldRange(state.doc, state.doc.lineAt(lineStart).number),
  ),
  codeFolding({ placeholderText: '…' }),
  foldGutter({ openText: '▾', closedText: '▸' }),
  keymap.of(foldKeymap),
];
