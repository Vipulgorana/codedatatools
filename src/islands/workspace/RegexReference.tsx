import { Icon } from './Icon';

/** [text to insert, meaning] */
type Entry = readonly [string, string];

const GROUPS: readonly { title: string; entries: readonly Entry[] }[] = [
  {
    title: 'Characters',
    entries: [
      ['.', 'Any character except a line break'],
      ['\\d', 'A digit, 0 to 9'],
      ['\\w', 'A letter from a to z, a digit or _'],
      ['\\s', 'A space, tab or line break'],
      ['[abc]', 'One of a, b or c'],
      ['[^abc]', 'Any character except a, b and c'],
      ['\\p{L}', 'A letter of any language (needs the u flag)'],
    ],
  },
  {
    title: 'How often',
    entries: [
      ['*', 'Zero or more times'],
      ['+', 'One or more times'],
      ['?', 'Zero or one time'],
      ['{2,4}', '2 to 4 times'],
      ['+?', 'One or more, but as few as possible'],
    ],
  },
  {
    title: 'Position',
    entries: [
      ['^', 'Start of the text, or of a line with the m flag'],
      ['$', 'End of the text, or of a line with the m flag'],
      ['\\b', 'Edge of a word'],
      ['(?=abc)', 'Followed by abc'],
      ['(?<!abc)', 'Not preceded by abc'],
    ],
  },
  {
    title: 'Groups',
    entries: [
      ['(abc)', 'Captures abc as $1, $2 and so on'],
      ['(?<name>abc)', 'Captures abc under a name'],
      ['(?:abc)', 'Groups without capturing'],
      ['a|b', 'Either a or b'],
      ['\\.', 'A real dot: \\ makes a special character ordinary'],
    ],
  },
];

/** Short list of the syntax. A press puts the characters into the pattern. */
export function RegexReference({ onInsert }: { onInsert: (text: string) => void }) {
  return (
    <details data-reference className="group rounded-md border border-border bg-surface-secondary">
      <summary className="flex min-h-control cursor-pointer list-none items-center gap-xs px-md py-xs text-label-md text-on-surface">
        <span className="inline-flex group-open:rotate-90">
          <Icon name="arrow_forward" size={18} />
        </span>
        Syntax reference
      </summary>
      <div className="grid grid-cols-1 gap-lg border-t border-border p-md sm:grid-cols-2 xl:grid-cols-4">
        {GROUPS.map(({ title, entries }) => (
          <div key={title}>
            <h3 className="mb-xs text-label-md text-on-surface">{title}</h3>
            <ul className="flex flex-col">
              {entries.map(([token, meaning]) => (
                <li key={token}>
                  <button
                    type="button"
                    title="Insert into the pattern"
                    onClick={() => onInsert(token)}
                    className="flex min-h-8 w-full items-baseline gap-sm rounded-sm px-xs py-xs text-left hover:bg-surface pointer-coarse:min-h-11"
                  >
                    <code className="w-28 shrink-0 font-mono text-mono-sm text-primary">
                      {token}
                    </code>
                    <span className="text-body-sm text-on-surface-secondary">{meaning}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </details>
  );
}
