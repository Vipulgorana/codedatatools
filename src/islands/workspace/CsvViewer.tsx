import { useDeferredValue, useMemo, useState } from 'react';
import { useGivenText } from './hooks';
import { compareCells, engine, type CsvViewData } from '../../engines/csv-view';
import { buttonClass } from '../../components/ui/variants';
import { ChooseButton } from './ImageInput';
import { DocCard } from './DocCard';
import { saveBlob } from '../../workspace/deliver';
import { writeRows } from '../../engines/csv-view/write';
import { Icon } from './Icon';
import { checkFileSize } from '../../workspace/files';
import { TextOrFile, type OpenedFile } from './TextOrFile';
import { Announcer, Message, WorkspaceFooter } from './parts';

const PAGE = 100;
const MAX_BYTES = 50_000_000;
const SAMPLE =
  'id,name,city,total\n007,Ada,London,120.50\n012,Grace,New York,9\n103,Linus,Helsinki,45';

export function CsvViewer({ name }: { name: string; sample: string; slug: string }) {
  const [text, setText] = useState(SAMPLE);
  useGivenText(text, setText);
  const [header, setHeader] = useState(true);
  const [filter, setFilter] = useState('');
  const [sort, setSort] = useState<{ column: number; down: boolean }>();
  const [page, setPage] = useState(0);
  const [fileError, setFileError] = useState('');
  const [file, setFile] = useState<OpenedFile>();
  const source = useDeferredValue(text);

  const result = useMemo(() => engine(source, undefined, { progress: () => undefined }), [source]);
  const data = result.ok ? (result.data as CsvViewData) : undefined;
  const head = (header ? data?.rows[0] : undefined) ?? [];
  const columns = Array.from(
    { length: data?.columns ?? 0 },
    (_, i) => head[i] || `Column ${i + 1}`,
  );
  const rows = useMemo(() => {
    const all = (data?.rows ?? []).slice(header ? 1 : 0);
    const wanted = filter.toLowerCase();
    const kept = wanted
      ? all.filter((r) => r.some((c) => c.toLowerCase().includes(wanted)))
      : [...all];
    if (sort)
      kept.sort((a, b) => {
        const x = a[sort.column] ?? '';
        const y = b[sort.column] ?? '';
        // Empty cells stay last in both directions.
        const order = compareCells(x, y);
        return sort.down && x !== '' && y !== '' ? -order : order;
      });
    return kept;
  }, [data, header, filter, sort]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const current = Math.min(page, pages - 1);

  async function open(files: File[]) {
    const chosen = files[0];
    if (!chosen) return;
    const problem = checkFileSize(chosen.size, MAX_BYTES);
    if (problem) return setFileError(problem.message);
    setFileError('');
    setSort(undefined);
    setFilter('');
    setPage(0);
    setText(await chosen.text());
    setFile({ name: chosen.name, size: chosen.size });
  }

  function download() {
    const all = header ? [columns, ...rows] : rows;
    saveBlob(new Blob([writeRows(all)], { type: 'text/csv' }), 'table.csv');
  }
  const clear = () => {
    setText('');
    setFile(undefined);
    setPage(0);
  };

  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={data ? 'success' : 'invalid'}
    >
      {fileError && <Message tone="error" role="alert" title={fileError} />}
      <DocCard
        actions={
          <>
            <button
              type="button"
              className={buttonClass('primary', 'sm')}
              disabled={!data}
              onClick={download}
            >
              <Icon name="download" size={16} />
              Download CSV
            </button>
            <ChooseButton
              label="Open file"
              isAgain
              multiple={false}
              accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values"
              onFiles={(f) => void open(f)}
            />
            <button
              type="button"
              className={buttonClass('neutral', 'sm')}
              onClick={() => {
                setText(SAMPLE);
                setFile(undefined);
                setPage(0);
              }}
            >
              <Icon name="description" size={16} />
              Try a sample
            </button>
            <button type="button" className={buttonClass('danger', 'sm')} onClick={clear}>
              Clear
            </button>
            <span className="flex-1" />
            <label className="flex items-center gap-xs text-body-sm text-on-surface">
              <input
                type="checkbox"
                checked={header}
                onChange={(e) => setHeader(e.target.checked)}
              />
              First row is a header
            </label>
            <label className="flex items-center gap-xs text-body-sm text-on-surface">
              Filter rows
              <input
                type="search"
                value={filter}
                className="min-h-control-sm w-40 min-w-0 rounded-base border border-border-input bg-surface px-md"
                onChange={(e) => {
                  setFilter(e.target.value);
                  setPage(0);
                }}
              />
            </label>
          </>
        }
        left={
          <TextOrFile
            fill
            label="CSV or TSV text"
            text={text}
            file={file}
            onText={(next) => {
              setText(next);
              setFile(undefined);
              setPage(0);
            }}
            onClose={clear}
          />
        }
        rightTitle="Table"
        rightNote={
          data ? (
            <span data-summary>
              {rows.length.toLocaleString('en-US')} rows, {data.columns} columns
            </span>
          ) : undefined
        }
        right={
          <>
            {!data && (
              <Message tone="error" role="alert" title={result.diagnostics[0]?.message ?? ''} />
            )}
            {data && (
              <>
                <div
                  role="region"
                  aria-label="Table"
                  // Focusable so the keyboard can scroll it (WCAG 2.1.1).
                  // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
                  tabIndex={0}
                  className="max-h-[60dvh] min-h-0 flex-1 overflow-auto rounded-base border border-border bg-editor lg:max-h-none"
                >
                  <table className="w-full border-collapse text-left text-body-sm text-on-editor">
                    <thead>
                      <tr className="border-b border-border">
                        {columns.map((column, i) => (
                          <th
                            key={i}
                            scope="col"
                            aria-sort={
                              sort?.column === i
                                ? sort.down
                                  ? 'descending'
                                  : 'ascending'
                                : undefined
                            }
                            className="sticky top-0 bg-surface-secondary px-xs py-xs whitespace-nowrap"
                          >
                            <button
                              type="button"
                              className={buttonClass('ghost', 'sm')}
                              onClick={() =>
                                setSort({ column: i, down: sort?.column === i && !sort.down })
                              }
                            >
                              {column}
                              {sort?.column === i ? (sort.down ? ' ↓' : ' ↑') : ''}
                            </button>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {rows.slice(current * PAGE, (current + 1) * PAGE).map((row, r) => (
                        <tr key={r}>
                          {columns.map((_, i) => (
                            <td key={i} className="max-w-[24rem] px-md py-xs font-mono break-words">
                              {row[i] ?? ''}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {pages > 1 && (
                  <div className="flex items-center gap-sm">
                    <button
                      type="button"
                      className={buttonClass('secondary', 'sm')}
                      disabled={current === 0}
                      onClick={() => setPage(current - 1)}
                    >
                      Previous
                    </button>
                    <span className="text-label-md text-on-surface">
                      Page {current + 1} of {pages}
                    </span>
                    <button
                      type="button"
                      className={buttonClass('secondary', 'sm')}
                      disabled={current >= pages - 1}
                      onClick={() => setPage(current + 1)}
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </>
        }
        status={data ? 'Press a column name to sort.' : undefined}
      />
      <Announcer message={data ? `${rows.length} rows` : ''} />
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
