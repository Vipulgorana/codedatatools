import { useId, useState, type KeyboardEvent } from 'react';
import { buttonClass, fieldClass, iconButtonClass } from '../../components/ui/variants';
import { ASCII, searchAscii, type AsciiRow } from '../../engines/ascii-table';
import { copyToClipboard } from '../../workspace/deliver';
import { Icon } from './Icon';
import { Announcer, WorkspaceFooter } from './parts';

const GROUPS = [
  { id: 'signs', label: 'All signs', has: (r: AsciiRow) => r.code > 32 && r.code < 127 },
  { id: 'letters', label: 'Letters', has: (r: AsciiRow) => /^[a-z]$/i.test(r.char) },
  { id: 'digits', label: 'Digits', has: (r: AsciiRow) => /^\d$/.test(r.char) },
  {
    id: 'marks',
    label: 'Punctuation',
    has: (r: AsciiRow) => r.code > 32 && r.code < 127 && !/^[a-z0-9]$/i.test(r.char),
  },
  {
    id: 'control',
    label: 'Control codes',
    has: (r: AsciiRow) => r.code <= 32 || r.code === 127,
  },
] as const;

const COLUMNS = ['Sign', 'Decimal', 'Hex', 'Octal', 'Binary', 'Name', 'In code'];
const cells = (r: AsciiRow) => [
  r.char,
  String(r.code),
  r.hex,
  r.octal,
  r.binary,
  r.name,
  r.escape ?? r.html ?? '',
];

/** What "copy the sign" gives. A control character cannot be seen, so its code is more useful. */
const signCopy = (r: AsciiRow) =>
  r.code < 32 || r.code === 127
    ? { text: r.escape ?? `\\x${r.hex}`, label: `the code for ${r.name}` }
    : { text: String.fromCharCode(r.code), label: r.name };

/** Every sign as a tile; the chosen one with each of its codes. The full table is one press away. */
export function AsciiTable({ name }: { name: string; sample: string; slug: string }) {
  const id = useId();
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<(typeof GROUPS)[number]['id']>('signs');
  const [chosen, setChosen] = useState(65);
  const [asTable, setAsTable] = useState(false);
  const [copied, setCopied] = useState('');
  const [note, setNote] = useState('');

  const inGroup = GROUPS.find((g) => g.id === group)?.has ?? (() => true);
  const searching = query.trim() !== '' || query === ' ';
  const rows = searching ? searchAscii(query) : ASCII.filter(inGroup);
  // A search shows its best answer beside the tiles.
  const detail =
    (searching && !rows.some((r) => r.code === chosen) ? rows[0] : ASCII[chosen]) ??
    (ASCII[65] as AsciiRow);

  const copy = async (key: string, text: string, label: string) => {
    try {
      await copyToClipboard(text);
      setCopied(key);
      setNote(`Copied ${label}.`);
    } catch {
      setCopied('');
      setNote('Your browser blocked copying. Allow the clipboard for this site and try again.');
    }
  };

  const onArrow = (e: KeyboardEvent<HTMLUListElement>) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = rows[rows.findIndex((r) => r.code === detail.code) + step];
    if (!next) return;
    setChosen(next.code);
    e.currentTarget.querySelector<HTMLButtonElement>(`[data-row="${next.code}"] button`)?.focus();
  };

  const facts = [
    ['decimal', String(detail.code)],
    ['hex', `0x${detail.hex}`],
    ['octal', detail.octal],
    ['binary', detail.binary],
    ['in HTML', detail.html ?? `&#${detail.code};`],
    ['in a URL', `%${detail.hex}`],
    ...(detail.escape ? [['in code', detail.escape]] : []),
  ] as const;

  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={rows.length > 0 ? 'success' : 'invalid'}
    >
      <div className="rounded-md border border-border-strong bg-surface lg:grid lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-sm p-md">
          <label htmlFor={id} className="sr-only">
            Find a character, a code or a name
          </label>
          <input
            id={id}
            type="search"
            autoComplete="off"
            spellCheck={false}
            className={`${fieldClass} min-h-control-md`}
            placeholder="Type a sign, a number or a name, such as A, 65 or comma"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="flex flex-wrap gap-xs" role="group" aria-label="Show only">
            {GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                className={buttonClass('secondary', 'sm')}
                aria-pressed={!searching && group === g.id}
                onClick={() => {
                  setGroup(g.id);
                  setQuery('');
                  setChosen(ASCII.find(g.has)?.code === 33 ? 65 : (ASCII.find(g.has)?.code ?? 65));
                }}
              >
                {g.label}
              </button>
            ))}
            <button
              type="button"
              className={`${buttonClass('ghost', 'sm')} ml-auto`}
              aria-pressed={asTable}
              onClick={() => setAsTable(!asTable)}
            >
              <Icon name="table_chart" size={16} />
              Show as table
            </button>
          </div>
          {rows.length === 0 && (
            <p className="text-body-md" data-lookup-empty>
              Nothing in ASCII fits &quot;{query.trim().slice(0, 40)}&quot;. It ends at 127, so
              letters such as é are not in it.
            </p>
          )}
          {!asTable && (
            // The arrow keys move between tiles; each tile is a button as well.
            // eslint-disable-next-line jsx-a11y-x/no-noninteractive-element-interactions
            <ul
              className="grid grid-cols-[repeat(auto-fill,minmax(2.25rem,1fr))] gap-1"
              onKeyDown={onArrow}
            >
              {rows.map((r) => (
                <li key={r.code} data-row={r.code}>
                  <button
                    type="button"
                    className="flex w-full cursor-pointer flex-col items-center rounded-sm border border-border py-0.5 text-on-surface hover:bg-surface-secondary aria-pressed:border-primary aria-pressed:bg-primary-container"
                    aria-pressed={r.code === detail.code}
                    onClick={() => setChosen(r.code)}
                  >
                    <b className="font-mono text-body-md">{r.char}</b>
                    <span className="text-label-sm text-on-surface-secondary">{r.code}</span>
                    <span className="sr-only">, {r.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {/* In the page from the start, for readers without scripts and for search engines. */}
          <div
            hidden={!asTable}
            className="max-h-[36rem] overflow-auto"
            // It scrolls, so the keyboard has to reach it.
            // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
            tabIndex={0}
            role="region"
            aria-label={`${name}, table`}
          >
            <table className="w-full text-left text-body-sm">
              <thead className="sticky top-0 bg-surface-secondary text-label-md">
                <tr>
                  {COLUMNS.map((c) => (
                    <th key={c} scope="col" className="px-sm py-xs">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(asTable ? rows : ASCII).map((r) => (
                  <tr key={r.code}>
                    {cells(r).map((cell, i) => (
                      <td key={COLUMNS[i]} className="px-sm py-xs font-mono text-mono-sm">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        {rows.length > 0 && (
          <div className="cdt-answer-out flex flex-col gap-sm border-border p-md lg:border-l">
            <div className="flex items-start justify-between gap-sm">
              <div>
                <p className="font-mono text-5xl font-semibold text-on-surface">{detail.char}</p>
                <p className="text-body-md text-on-surface-secondary">{detail.name}</p>
              </div>
              <button
                type="button"
                className={buttonClass('secondary', 'sm')}
                aria-label={`Copy sign, ${signCopy(detail).label}`}
                onClick={() => void copy('sign', signCopy(detail).text, signCopy(detail).label)}
              >
                <Icon name={copied === 'sign' ? 'check_circle' : 'content_copy'} size={16} />
                Copy sign
              </button>
            </div>
            <dl className="grid grid-cols-2 gap-x-md">
              {facts.map(([label, value]) => (
                <div key={label} className="flex flex-col border-t border-border-strong py-xs">
                  <dt className="order-2 text-body-sm text-on-surface-secondary">{label}</dt>
                  <dd className="flex items-center justify-between gap-xs">
                    <span className="font-mono text-body-md font-semibold break-all text-on-surface">
                      {value}
                    </span>
                    <button
                      type="button"
                      className={iconButtonClass}
                      aria-label={`Copy ${label}`}
                      onClick={() => void copy(label, value, label)}
                    >
                      <Icon name={copied === label ? 'check_circle' : 'content_copy'} size={16} />
                    </button>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>
      <Announcer message={note} />
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
