/** Which part of a changed value to mark: everything between the shared start and the shared end. */
export interface TextPart {
  text: string;
  mark: boolean;
}

/** Longer values are shortened for display. The full text stays in the editors. */
const MAX_SHOWN = 2_000;
const CONTEXT = 200;

const splitsPair = (s: string, at: number) =>
  /^[\uD800-\uDBFF][\uDC00-\uDFFF]/.test(s.slice(at - 1, at + 1));

function shorten(text: string, keep: 'start' | 'end' | 'both'): string {
  const size = keep === 'both' ? CONTEXT * 2 : CONTEXT;
  if (text.length <= size) return text;
  const note = ` … ${(text.length - size).toLocaleString('en-US')} more characters … `;
  const start = keep === 'end' ? '' : text.slice(0, CONTEXT);
  const end = keep === 'start' ? '' : text.slice(-CONTEXT);
  return start + note + end;
}

/** One value on its own, shortened if it is very long. */
export function shownText(text: string): string {
  return text.length > MAX_SHOWN ? shorten(text, 'both') : text;
}

export function markChange(left: string, right: string): { left: TextPart[]; right: TextPart[] } {
  const shorter = Math.min(left.length, right.length);
  let start = 0;
  while (start < shorter && left[start] === right[start]) start++;
  if (splitsPair(left, start) || splitsPair(right, start)) start--;
  let end = 0;
  while (end < shorter - start && left.at(-1 - end) === right.at(-1 - end)) end++;
  if (splitsPair(left, left.length - end) || splitsPair(right, right.length - end)) end--;

  const long = Math.max(left.length, right.length) > MAX_SHOWN;
  const parts = (s: string): TextPart[] => {
    const before = s.slice(0, start);
    const changed = s.slice(start, s.length - end);
    const after = s.slice(s.length - end);
    return [
      { text: long ? shorten(before, 'end') : before, mark: false },
      { text: long ? shorten(changed, 'both') : changed, mark: true },
      { text: long ? shorten(after, 'start') : after, mark: false },
    ].filter((p) => p.text !== '');
  };
  return { left: parts(left), right: parts(right) };
}
