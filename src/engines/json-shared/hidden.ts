/** Names a character that nobody can see where a JSON parser stops, and offers to take it out. */
import type { Diagnostic } from '../../workspace/contracts';
import { codePointLabel, hiddenKind } from '../invisible-shared/characters';

type Edit = NonNullable<Diagnostic['fix']>['edits'][number];

/**
 * Edits for the hidden characters outside strings, from `offset` on. A string ends at its line, as a
 * line break inside one is a mistake of its own, so one missing quote does not turn the rest around.
 */
function editsFrom(input: string, offset: number): { edits: Edit[]; count: number } {
  const edits: Edit[] = [];
  let count = 0;
  let inString = false;
  for (let i = offset; i < input.length; i++) {
    const code = input.codePointAt(i) as number;
    if (code === 10 || code === 13) inString = false;
    else if (code === 34) inString = !inString;
    else if (inString) {
      if (code === 92) i++;
    } else {
      const kind = code < 32 || code > 126 ? hiddenKind(code) : null;
      const to = i + (code > 0xffff ? 2 : 1);
      if (kind) {
        count++;
        const last = edits.at(-1);
        if (last?.to === i) {
          last.to = to;
          last.insert += kind.replacement;
        } else edits.push({ from: i, to, insert: kind.replacement });
      }
      i = to - 1;
    }
  }
  return { edits, count };
}

/** `null` when the character at `offset` can be seen, or is ordinary white space. */
export function hiddenProblem(
  input: string,
  offset: number,
  inString: boolean,
): { message: string; fix: NonNullable<Diagnostic['fix']> } | null {
  const code = input.codePointAt(offset);
  const kind = code === undefined ? null : hiddenKind(code);
  if (code === undefined || !kind) return null;
  const name = `${kind.name} (${codePointLabel(code)})`;
  if (inString)
    return {
      message: `There is an invisible character inside this string: ${name}. JSON does not allow it there.`,
      fix: {
        label: 'Remove invisible character',
        edits: [{ from: offset, to: offset + 1, insert: '' }],
      },
    };
  const { edits, count } = editsFrom(input, offset);
  const isSpace = kind.replacement !== '';
  const what = isSpace
    ? `This looks like an ordinary space or line break, but it is another character: ${name}.`
    : `There is an invisible character here: ${name}.`;
  const more =
    count > 1 ? ` The text has ${count.toLocaleString('en-US')} such characters from here on.` : '';
  return {
    message: `${what} JSON does not allow it outside quotes.${more}`,
    fix: {
      label:
        count > 1
          ? `Fix all ${count.toLocaleString('en-US')} characters`
          : isSpace
            ? 'Replace with an ordinary one'
            : 'Remove invisible character',
      edits,
    },
  };
}
