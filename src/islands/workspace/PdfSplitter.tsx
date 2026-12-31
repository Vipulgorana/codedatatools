/** Takes pages out of a PDF, or cuts it into several files (ADR-079). */
import { useEffect, useRef, useState } from 'react';
import { formatFileSize } from '../../engines/image-output';
import {
  baseName,
  describePages,
  MAX_PDF_BYTES,
  parsePages,
  plural,
} from '../../engines/pdf-shared';
import { partName, planSplit, SPLITS, type SplitMode } from '../../engines/pdf-split';
import { recallOptions, rememberOptions } from '../../workspace/remembered-options';
import { saveBlob } from '../../workspace/deliver';
import { FileStudio } from './FileStudio';
import { type Deliver, isDownload, OpenFilesIn } from './OpenFilesIn';
import type { OptionField, OptionValue } from './OptionsBar';
import { Announcer, Message, ToolbarButton } from './parts';
import { saveFiles } from './PdfBatchWorkspace';
import { PDF_ACCEPT, pdfBlob, pdfMessage, runPdf, samplePdf } from './pdfFiles';
import {
  ClosedPdf,
  openSource,
  PageThumb,
  pdfHint,
  readSource,
  useClosing,
  type PdfSource,
} from './PdfParts';

type Values = Record<string, OptionValue>;
const optionsFor = (mode: OptionValue | undefined): OptionField[] => [
  {
    type: 'select',
    id: 'mode',
    label: 'Split',
    default: 'extract',
    choices: Object.entries(SPLITS).map(([value, label]) => ({ value, label })),
  },
  ...(mode === 'every'
    ? [
        {
          type: 'number' as const,
          id: 'every',
          label: 'Pages per file',
          default: 2,
          min: 1,
          max: 1000,
        },
      ]
    : mode === 'single'
      ? []
      : [
          {
            type: 'text' as const,
            id: 'pages',
            label: mode === 'ranges' ? 'Ranges' : 'Pages',
            hint:
              mode === 'ranges'
                ? 'Each range becomes a file: 1-3, 4-10 makes two.'
                : 'Click the pages or type them, for example 1-3, 8.',
            default: '',
            placeholder: '1-3, 8',
          },
        ]),
];
const defaults: Values = { mode: 'extract', pages: '', every: 2 };

export function PdfSplitter({ name }: { name: string }) {
  const [source, setSource] = useState<PdfSource | null>(null);
  const [values, setValues] = useState<Values>(() => {
    const first = recallOptions('split-pdf', optionsFor('extract'));
    return { ...defaults, ...first, ...recallOptions('split-pdf', optionsFor(first['mode'])) };
  });
  const [problem, setProblem] = useState('');
  const [said, setSaid] = useState('');
  const [progress, setProgress] = useState<string | null>(null);
  const choose = useRef<HTMLButtonElement>(null);
  const run = useRef<AbortController | null>(null);
  useClosing(source ? [source] : []);
  useEffect(() => () => run.current?.abort(), []);

  const busy = progress !== null;
  const view = source?.view;
  const count = view?.numPages ?? 0;
  const mode = values['mode'] as SplitMode;
  const text = String(values['pages'] ?? '');
  const options = optionsFor(mode);
  const plan = view
    ? planSplit(count, mode, { pages: text, every: Number(values['every']) })
    : null;
  const parts = plan?.ok ? plan.parts : [];
  const isEmptyText = (mode === 'extract' || mode === 'ranges') && !text.trim();

  async function add(files: readonly File[], pages?: string) {
    const [file] = files;
    if (!file || busy) return;
    setProblem(files.length > 1 ? 'One PDF at a time. Only the first file was opened.' : '');
    setSaid('');
    setSource(await readSource(file, MAX_PDF_BYTES));
    setValues((v) => ({ ...v, pages: pages ?? '' }));
  }
  function clear() {
    setSource(null);
    setProblem('');
    setSaid('');
    setValues((v) => ({ ...v, pages: '' }));
    choose.current?.focus();
  }
  const change = (next: Values) => {
    setValues(next);
    setSaid('');
    rememberOptions('split-pdf', optionsFor(next['mode']), next);
  };
  function toggle(page: number) {
    const list = parsePages(text, count);
    const chosen = new Set(list.ok && text.trim() ? list.pages : []);
    if (!chosen.delete(page)) chosen.add(page);
    change({ ...values, pages: describePages([...chosen].sort((a, b) => a - b)) });
  }
  async function split(deliver: Deliver = saveBlob) {
    if (!source || !plan?.ok || busy) return;
    const stop = new AbortController();
    run.current = stop;
    setProblem('');
    setSaid('');
    setProgress('Making the files…');
    try {
      const { bytes, password } = source;
      const { files } = await runPdf(
        { task: 'split', file: { bytes, password }, parts },
        stop.signal,
        (done, total) => {
          if (total > 1) setProgress(`Making file ${done + 1} of ${total}…`);
        },
      );
      const base = baseName(source.name);
      const made = files.map((f, i) => ({
        name: partName(base, parts[i] ?? [], count),
        blob: pdfBlob(f),
      }));
      const [first] = made;
      if (!isDownload(deliver)) {
        if (first) deliver(first.blob, first.name);
        return;
      }
      await saveFiles(made, `${base}-split`);
      const size = made.reduce((sum, f) => sum + f.blob.size, 0);
      setSaid(
        made.length === 1
          ? `Downloaded ${made[0]?.name}, ${formatFileSize(size)}.`
          : `Downloaded ${made.length} files in a ZIP, ${formatFileSize(size)}.`,
      );
    } catch (error) {
      if (!stop.signal.aborted) setProblem(pdfMessage(error));
    } finally {
      setProgress(null);
    }
  }

  const optionProps = {
    options,
    values,
    onChange: (id: string, value: OptionValue) => change({ ...values, [id]: value }),
    onReset: () => change(defaults),
  };
  /** The new files that a page goes into, counted from 1. */
  const filesOf = (page: number) =>
    parts.flatMap((list, i) => (list.includes(page) ? [i + 1] : []));
  return (
    <FileStudio
      name={name}
      status={busy ? 'running' : view ? 'success' : source ? 'invalid' : 'empty'}
      isEmpty={source === null}
      actionsLabel="PDF actions"
      hint={pdfHint(false)}
      choose={{
        label: 'Choose PDF',
        again: 'Choose another PDF',
        accept: PDF_ACCEPT,
        onFiles: (files) => void add(files),
        buttonRef: choose,
      }}
      onSample={() => void samplePdf().then((file) => add([file], '2-3'))}
      onClear={clear}
      isBusy={busy}
      progress={progress}
      headline={source?.name}
      detail={
        view && (
          <p data-split-summary>
            {said ||
              `${plural(count, 'page')}. ${
                isEmptyText
                  ? 'Choose the pages you want.'
                  : parts.length === 1
                    ? `The new file has ${plural(parts[0]?.length ?? 0, 'page')}.`
                    : parts.length > 1
                      ? `This makes ${parts.length} files.`
                      : ''
              }`}
          </p>
        )
      }
      main={
        <ToolbarButton
          variant="secondary"
          icon="download"
          disabled={parts.length === 0 || busy}
          reason={busy ? 'the files are being made' : view ? 'no page chosen yet' : 'no file yet'}
          onClick={() => void split()}
        >
          {parts.length > 1 ? `Download ${parts.length} files` : 'Download PDF'}
        </ToolbarButton>
      }
      openIn={
        // The next tool starts with one file.
        parts.length === 1 && (
          <OpenFilesIn
            isWide
            toolName={name}
            make={(deliver) => void split(deliver)}
            disabled={busy}
            reason="the PDF is being made"
          />
        )
      }
      messages={
        <>
          {problem && <Message tone="error" role="alert" title={problem} />}
          {plan && !plan.ok && !isEmptyText && <Message tone="warning" title={plan.message} />}
          {source && !view && (
            <ClosedPdf
              source={source}
              onPassword={async (password) => setSource(await openSource(source, password))}
            />
          )}
          <Announcer message={said} />
        </>
      }
      settings={optionProps}
    >
      {view && (
        <ol
          aria-label="Pages"
          className="grid grid-cols-2 gap-md p-md sm:grid-cols-4 xl:grid-cols-5"
        >
          {Array.from({ length: count }, (_, i) => i + 1).map((page) => {
            const files = filesOf(page);
            const isOn = files.length > 0;
            const label =
              parts.length > 1 && isOn ? `${page}, file ${files.join(' and ')}` : `${page}`;
            const look = `flex w-full flex-col items-center gap-xs rounded-base border-2 p-sm ${isOn ? 'border-primary bg-primary-container' : 'border-transparent bg-surface-secondary'}`;
            const content = (
              <>
                <PageThumb view={view} page={page} label="" />
                <span className="text-body-sm text-on-surface">{label}</span>
              </>
            );
            return (
              <li key={page} className="min-w-0" data-pdf-page data-files={files.join(' ')}>
                {mode === 'extract' ? (
                  <button
                    type="button"
                    aria-pressed={isOn}
                    aria-label={`Page ${label}`}
                    className={`${look} cursor-pointer hover:border-border-strong`}
                    onClick={() => toggle(page)}
                  >
                    {content}
                  </button>
                ) : (
                  <div className={look}>{content}</div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </FileStudio>
  );
}
