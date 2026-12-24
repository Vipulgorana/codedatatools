/** Turns the lines of a JSON comparison into rows with syntax colors and marked changes. */
import type { ReactNode } from 'react';
import { ROW_KINDS, SAME_TEXT, type DiffRow } from '../../engines/json-diff';
import { markChange, shownText, type TextPart } from '../../workspace/mark-change';
import type { DiffTone } from './DiffControls';
import { MARK_CLASS, type DiffRowView } from './DiffRows';

/** Deeper lines keep this indentation, so that their text stays inside the panel. */
const MAX_INDENT = 24;

function valueClass(raw: string): string {
  const c = raw.charAt(0);
  if (c === '"') return 'text-json-string';
  if (c === '-' || (c >= '0' && c <= '9')) return 'text-json-number';
  return c === 't' || c === 'f' || c === 'n' ? 'text-json-atom' : '';
}

/** Line numbers of each row in the two formatted documents. */
export function numberLines(rows: readonly DiffRow[]): { left: Uint32Array; right: Uint32Array } {
  const left = new Uint32Array(rows.length);
  const right = new Uint32Array(rows.length);
  let l = 0;
  let r = 0;
  rows.forEach((row, i) => {
    if (row[3] !== null) left[i] = ++l;
    if (row[4] !== null) right[i] = ++r;
  });
  return { left, right };
}

export function jsonRowView(
  row: DiffRow,
  lines: { left: number; right: number },
  hidden: ReadonlySet<DiffTone>,
): DiffRowView {
  const [kind, depth, rawKey, left, rightText, commas, , rightRawKey] = row;
  const right = rightText === SAME_TEXT ? left : rightText;
  const found = ROW_KINDS[kind] ?? 'same';
  const tone = found === 'same' || found === 'ignored' || hidden.has(found) ? 'same' : found;

  const whole = (text: string): TextPart[] => [
    { text: shownText(text), mark: tone === 'type' && !'[]{}'.includes(text) },
  ];
  const parts =
    tone === 'value' && left !== null && right !== null
      ? markChange(left, right)
      : { left: whole(left ?? ''), right: whole(right ?? '') };
  const markClass = tone === 'type' || tone === 'value' ? MARK_CLASS[tone] : '';

  const content = (key: string, raw: string, shown: TextPart[], comma: boolean): ReactNode => (
    <span className={found === 'ignored' ? 'text-on-surface-secondary italic' : undefined}>
      {'  '.repeat(Math.min(depth, MAX_INDENT))}
      {key && (
        <>
          <span className={found === 'ignored' ? '' : 'text-json-key'}>{shownText(key)}</span>
          {': '}
        </>
      )}
      <span className={found === 'ignored' ? '' : valueClass(raw)}>
        {shown.map((p, i) =>
          p.mark ? (
            <mark key={i} className={markClass}>
              {p.text}
            </mark>
          ) : (
            p.text
          ),
        )}
      </span>
      {comma && ','}
    </span>
  );
  return {
    tone,
    left:
      left === null
        ? null
        : { line: lines.left, content: content(rawKey, left, parts.left, (commas & 1) !== 0) },
    right:
      right === null
        ? null
        : {
            line: lines.right,
            content: content(rightRawKey ?? rawKey, right, parts.right, (commas & 2) !== 0),
          },
  };
}
