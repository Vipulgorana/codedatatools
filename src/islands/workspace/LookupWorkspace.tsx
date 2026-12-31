import { useId, useState } from 'react';
import { buttonClass, fieldClass } from '../../components/ui/variants';
import { copyToClipboard } from '../../workspace/deliver';
import { Icon } from './Icon';
import { Announcer, WorkspaceFooter } from './parts';

export interface LookupColumn<Row> {
  heading: string;
  cell: (row: Row) => string;
  mono?: boolean;
  /** Hidden on narrow screens. */
  wideOnly?: boolean;
}
export interface LookupConfig<Row> {
  toolName: string;
  searchLabel: string;
  placeholder: string;
  search: (query: string) => readonly Row[];
  columns: readonly LookupColumn<Row>[];
  rowId: (row: Row) => string;
  /** What the button of a row copies, and what it is called. */
  copy: (row: Row) => { text: string; label: string };
  filters?: readonly { label: string; query: string }[];
  /** Shown when nothing fits. */
  nothing: (query: string) => string;
}

/** A table that is searched while typing. The whole table is in the page before any script runs. */
export function LookupWorkspace<Row>({ config }: { config: LookupConfig<Row> }) {
  const id = useId();
  const [query, setQuery] = useState('');
  const [copied, setCopied] = useState('');
  const [note, setNote] = useState('');
  const rows = config.search(query);

  const copy = async (row: Row) => {
    const { text, label } = config.copy(row);
    try {
      await copyToClipboard(text);
      setCopied(config.rowId(row));
      setNote(`Copied ${label}.`);
    } catch {
      setCopied('');
      setNote('Your browser blocked copying. Allow the clipboard for this site and try again.');
    }
  };

  return (
    <section
      aria-label={`${config.toolName} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={rows.length > 0 ? 'success' : 'invalid'}
    >
      <div className="overflow-hidden rounded-md border border-border bg-surface-secondary">
        <div className="flex flex-wrap items-end gap-md border-b border-border p-md">
          <div className="flex min-w-[min(100%,18rem)] flex-1 flex-col gap-xs">
            <label htmlFor={id} className="text-label-md">
              {config.searchLabel}
            </label>
            <input
              id={id}
              type="search"
              autoComplete="off"
              spellCheck={false}
              className={`${fieldClass} min-h-control-md`}
              placeholder={config.placeholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          {config.filters && (
            <div className="flex flex-wrap gap-xs" role="group" aria-label="Show only">
              {config.filters.map((f) => (
                <button
                  key={f.label}
                  type="button"
                  className={buttonClass('secondary', 'sm')}
                  aria-pressed={query === f.query}
                  onClick={() => setQuery(query === f.query ? '' : f.query)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}
        </div>
        {rows.length === 0 ? (
          <p className="bg-surface p-md text-body-md" data-lookup-empty>
            {config.nothing(query.trim())}
          </p>
        ) : (
          <div
            className="max-h-[36rem] overflow-auto bg-surface"
            // It scrolls, so the keyboard has to reach it.
            // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
            tabIndex={0}
            role="region"
            aria-label={`${config.toolName}, table`}
          >
            <table className="w-full text-left text-body-sm">
              <thead className="sticky top-0 bg-surface-secondary text-label-md">
                <tr>
                  {config.columns.map((c) => (
                    <th
                      key={c.heading}
                      scope="col"
                      className={`px-md py-sm ${c.wideOnly ? 'max-md:hidden' : ''}`}
                    >
                      {c.heading}
                    </th>
                  ))}
                  <th scope="col" className="px-md py-sm">
                    <span className="sr-only">Copy</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((row) => {
                  const rowId = config.rowId(row);
                  return (
                    <tr key={rowId} data-row={rowId}>
                      {config.columns.map((c, i) => {
                        const className = `px-md py-sm align-top ${c.mono ? 'font-mono text-mono-sm whitespace-nowrap' : ''} ${c.wideOnly ? 'max-md:hidden' : ''}`;
                        return i === 0 ? (
                          <th key={c.heading} scope="row" className={`${className} font-semibold`}>
                            {c.cell(row)}
                          </th>
                        ) : (
                          <td key={c.heading} className={className}>
                            {c.cell(row)}
                          </td>
                        );
                      })}
                      <td className="px-md py-xs text-right align-top">
                        <button
                          type="button"
                          className={buttonClass('ghost', 'sm')}
                          aria-label={`Copy ${config.copy(row).label}`}
                          onClick={() => void copy(row)}
                        >
                          <Icon
                            name={copied === rowId ? 'check_circle' : 'content_copy'}
                            size={16}
                          />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Announcer message={note} />
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
