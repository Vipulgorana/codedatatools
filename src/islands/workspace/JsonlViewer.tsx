import { useDeferredValue, useMemo, useState } from 'react';
import { useGivenText } from './hooks';
import { cell, engine, type JsonlData } from '../../engines/jsonl-view';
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
  '{"time":"2026-03-01T09:00:00Z","level":"info","message":"Server started","port":8080}\n{"time":"2026-03-01T09:00:05Z","level":"error","message":"Database timeout","retry":true}\n{"time":"2026-03-01T09:00:09Z","level":"info","message":"Connected"}';

export function JsonlViewer({ name }: { name: string; sample: string; slug: string }) {
  const [text, setText] = useState(SAMPLE);
  useGivenText(text, setText);
  const [filter, setFilter] = useState('');
  const [onlyBad, setOnlyBad] = useState(false);
  const [page, setPage] = useState(0);
  const [fileError, setFileError] = useState('');
  const [file, setFile] = useState<OpenedFile>();
  const source = useDeferredValue(text);
  const result = useMemo(() => engine(source, undefined, { progress: () => undefined }), [source]);
  const data = result.ok ? (result.data as JsonlData) : undefined;
  const rows = useMemo(() => {
    const wanted = filter.toLowerCase();
    return (data?.records ?? []).filter(
      (r) => (!onlyBad || r.problem) && (!wanted || r.text.toLowerCase().includes(wanted)),
    );
  }, [data, filter, onlyBad]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const current = Math.min(page, pages - 1);
  // Lines that are not objects have no fields, so they show as they are.
  const columns = data?.columns ?? [];

  async function open(files: File[]) {
    const chosen = files[0];
    if (!chosen) return;
    const problem = checkFileSize(chosen.size, MAX_BYTES);
    if (problem) return setFileError(problem.message);
    setFileError('');
    setFilter('');
    setOnlyBad(false);
    setPage(0);
    setText(await chosen.text());
    setFile({ name: chosen.name, size: chosen.size });
  }

  const summary = data
    ? `${data.records.length.toLocaleString('en-US')} records, ${data.invalid.toLocaleString('en-US')} invalid`
    : '';

  function download() {
    const names = columns.length ? columns : ['Value'];
    const lines = rows
      .filter((r) => !r.problem)
      .map((r) => (columns.length ? columns.map((c) => cell(r.value, c)) : [r.text]));
    saveBlob(new Blob([writeRows([names, ...lines])], { type: 'text/csv' }), 'records.csv');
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
              disabled={!data || rows.every((r) => r.problem)}
              onClick={download}
            >
              <Icon name="download" size={16} />
              Download as CSV
            </button>
            <ChooseButton
              label="Open file"
              isAgain
              multiple={false}
              accept=".jsonl,.ndjson,.log,.txt,application/x-ndjson"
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
                checked={onlyBad}
                onChange={(e) => {
                  setOnlyBad(e.target.checked);
                  setPage(0);
                }}
              />
              Invalid lines only
            </label>
            <label className="flex items-center gap-xs text-body-sm text-on-surface">
              Filter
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
            label="JSON Lines text"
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
        rightNote={data ? <span data-summary>{summary}</span> : undefined}
        right={
          <>
            {!data && (
              <Message tone="error" role="alert" title={result.diagnostics[0]?.message ?? ''} />
            )}
            {data && (
              <>
                <div
                  role="region"
                  aria-label="Records"
                  // Focusable so the keyboard can scroll it (WCAG 2.1.1).
                  // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
                  tabIndex={0}
                  className="max-h-[60dvh] min-h-0 flex-1 overflow-auto rounded-base border border-border bg-editor lg:max-h-none"
                >
                  <table className="w-full border-collapse text-left text-body-sm text-on-editor">
                    <thead>
                      <tr className="border-b border-border">
                        {['Line', ...(columns.length ? columns : ['Value'])].map((column) => (
                          <th
                            key={column}
                            scope="col"
                            className="sticky top-0 bg-surface-secondary px-md py-xs whitespace-nowrap"
                          >
                            {column}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {rows.slice(current * PAGE, (current + 1) * PAGE).map((record) => {
                        const isFields = columns.some((c) => cell(record.value, c) !== '');
                        return (
                          <tr key={record.line}>
                            <td className="px-md py-xs font-mono">{record.line}</td>
                            {record.problem || !isFields ? (
                              <td
                                colSpan={columns.length || 1}
                                className="px-md py-xs font-mono break-all"
                              >
                                {record.problem && (
                                  <span className="block font-sans text-error-fg">
                                    {record.problem}
                                  </span>
                                )}
                                {record.text.slice(0, 500)}
                              </td>
                            ) : (
                              columns.map((c) => (
                                <td
                                  key={c}
                                  className="max-w-[24rem] min-w-24 px-md py-xs font-mono break-words"
                                >
                                  {cell(record.value, c)}
                                </td>
                              ))
                            )}
                          </tr>
                        );
                      })}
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
      />
      <Announcer message={summary} />
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
