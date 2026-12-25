/**
 * Shared workspace for tools that turn PDF files into other files (`template: 'pdf'`, ADR-079).
 * Files are handled one after the other, and again when a setting changes. They stay in memory only.
 */
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { buttonClass } from '../../components/ui/variants';
import { describeChange, formatFileSize, uniqueNames } from '../../engines/image-output';
import { MAX_PDF_BYTES } from '../../engines/pdf-shared';
import { buildZip } from '../../engines/zip-store';
import { recallOptions, rememberOptions } from '../../workspace/remembered-options';
import { useMediaQuery, useProvidedFiles } from './hooks';
import { Icon } from './Icon';
import { saveBlob } from './imageCanvas';
import { ChooseButton, DropArea } from './ImageInput';
import { BlobPreview } from './ImagePreview';
import { OpenFilesIn } from './OpenFilesIn';
import {
  OptionsBar,
  OptionsPanel,
  PANEL_MIN_OPTIONS,
  ResetOptions,
  SettingsSheet,
  type OptionField,
  type OptionValue,
} from './OptionsBar';
import { Announcer, Message, ToolbarButton, WorkspaceFooter } from './parts';
import { closeView, PDF_ACCEPT, pdfMessage, samplePdf, viewPdf } from './pdfFiles';
import {
  isOpen,
  openSource,
  PageButtons,
  PageCanvas,
  pageCount,
  PasswordForm,
  PdfHint,
  readSource,
  sourceFile,
  useClosing,
  type OpenPdf,
  type PdfSource,
} from './PdfParts';

const MAX_FILES = 20;
const PREVIEW_SIDE = 1100;

export type PdfValues = Record<string, OptionValue>;
export interface PdfJob extends OpenPdf {
  values: PdfValues;
  signal: AbortSignal;
  onProgress: (done: number, total: number) => void;
}
export interface MadeFile {
  name: string;
  blob: Blob;
}
export interface MadePdf {
  files: MadeFile[];
  /** Replaces "report.pdf, 1.2 MB (40% smaller)". */
  summary?: string;
  notes?: readonly string[];
  /** How the result is shown: as a PDF, one picture for each page, plain text, or not at all. */
  preview: 'pdf' | 'images' | 'text' | 'none';
  /** Opens the result for the preview. */
  password?: string;
}
export interface PdfBatchConfig {
  toolName: string;
  /** Under this ID the browser keeps the settings. */
  toolId: string;
  /** Names the ZIP file, for example "compressed-pdfs". */
  zipName: string;
  /** May depend on the values, for example to hide a field that has no effect. */
  options: (values: PdfValues) => readonly OptionField[];
  process: (job: PdfJob) => Promise<MadePdf>;
  /** What the visitor has to do before the tool can start, for example type a password. */
  waitsFor?: (values: PdfValues) => string | null;
  /** Settings that the sample needs to show something. */
  sampleValues?: PdfValues;
  samplePassword?: string;
  sampleHasForm?: boolean;
}

type Result = { key: string } & ({ made: MadePdf } | { problem: string });

const defaultsOf = (config: PdfBatchConfig): PdfValues => {
  const values: PdfValues = {};
  // Options can appear when others change, so their defaults are read twice.
  for (let i = 0; i < 2; i++) for (const o of config.options(values)) values[o.id] ??= o.default;
  return values;
};
const firstValues = (config: PdfBatchConfig): PdfValues => {
  let values = defaultsOf(config);
  for (let i = 0; i < 2; i++)
    values = { ...values, ...recallOptions(config.toolId, config.options(values)) };
  return values;
};
const sizeOf = (made: MadePdf) => made.files.reduce((sum, f) => sum + f.blob.size, 0);

export async function saveFiles(files: readonly MadeFile[], zipName: string): Promise<void> {
  const [only] = files;
  if (!only) return;
  if (files.length === 1) return saveBlob(only.blob, only.name);
  const names = uniqueNames(files.map((f) => f.name));
  const entries = await Promise.all(
    files.map(async (file, i) => ({
      name: names[i] as string,
      bytes: new Uint8Array(await file.blob.arrayBuffer()),
    })),
  );
  const parts = buildZip(entries, new Date()) as Uint8Array<ArrayBuffer>[];
  saveBlob(new Blob(parts, { type: 'application/zip' }), `${zipName}.zip`);
}

export function PdfBatchWorkspace({ config }: { config: PdfBatchConfig }) {
  const [sources, setSources] = useState<PdfSource[]>([]);
  const [results, setResults] = useState<Readonly<Record<number, Result>>>({});
  const [values, setValues] = useState<PdfValues>(() => firstValues(config));
  const [selected, setSelected] = useState<number | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [notice, setNotice] = useState('');
  const [said, setSaid] = useState('');
  const [reading, setReading] = useState(0);
  const choose = useRef<HTMLButtonElement>(null);
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  useClosing(sources);
  useProvidedFiles(() => sources.map(sourceFile));

  const options = config.options(values);
  const key = JSON.stringify(options.map((o) => values[o.id] ?? o.default));
  const all = { ...Object.fromEntries(options.map((o) => [o.id, o.default])), ...values };
  const waiting = config.waitsFor?.(all) ?? null;
  const open = sources.filter(isOpen);
  const pending = waiting ? [] : open.filter((s) => results[s.id]?.key !== key);
  const made = waiting
    ? []
    : open.flatMap((s) => {
        const result = results[s.id];
        return result && 'made' in result ? [result.made] : [];
      });
  const status =
    sources.length === 0
      ? reading
        ? 'running'
        : 'empty'
      : pending.length > 0 || reading
        ? 'running'
        : made.length > 0
          ? 'success'
          : waiting && open.length > 0
            ? 'empty'
            : 'invalid';

  const processNext = useEffectEvent(async (source: OpenPdf, signal: AbortSignal) => {
    let result: Result;
    setProgress(null);
    try {
      const onProgress = (done: number, total: number) => {
        if (!signal.aborted) setProgress({ done, total });
      };
      result = { key, made: await config.process({ ...source, values: all, signal, onProgress }) };
    } catch (error) {
      result = { key, problem: pdfMessage(error) };
    }
    if (signal.aborted) return;
    setProgress(null);
    setResults((r) => ({ ...r, [source.id]: result }));
    if (pending.length === 1)
      setSaid(`${open.length} ${open.length === 1 ? 'file' : 'files'} ready`);
  });
  const next = pending[0];
  const nextIdPending = next?.id;
  useEffect(() => {
    if (nextIdPending === undefined) return;
    const stop = new AbortController();
    // A short pause, so that typing does not start a run for every letter.
    const timer = window.setTimeout(() => void processNext(next as OpenPdf, stop.signal), 300);
    return () => {
      stop.abort();
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `next` changes with every render
  }, [nextIdPending, key]);

  async function add(files: readonly File[], password?: string) {
    setNotice('');
    setSaid('');
    const room = MAX_FILES - sources.length;
    if (files.length > room)
      setNotice(`Up to ${MAX_FILES} files fit in the list. The others were left out.`);
    setReading((n) => n + 1);
    for (const file of files.slice(0, room)) {
      let source = await readSource(file, MAX_PDF_BYTES);
      if (source.isLocked && password) source = await openSource(source, password);
      setSources((s) => [...s, source]);
      if (isOpen(source)) setSelected((id) => id ?? source.id);
    }
    setReading((n) => n - 1);
  }
  async function unlock(source: PdfSource, password: string) {
    const opened = await openSource(source, password);
    setSources((list) => list.map((s) => (s.id === source.id ? opened : s)));
    if (isOpen(opened)) {
      setSelected((id) => id ?? source.id);
      choose.current?.focus();
    }
  }
  function remove(id: number) {
    const left = sources.filter((s) => s.id !== id);
    setSources(left);
    if (selected === id) setSelected(left.find(isOpen)?.id ?? null);
    choose.current?.focus();
  }
  function clear() {
    setSources([]);
    setResults({});
    setSelected(null);
    setNotice('');
    setSaid('');
    choose.current?.focus();
  }

  const change = (nextValues: PdfValues) => {
    setValues(nextValues);
    rememberOptions(config.toolId, config.options(nextValues), nextValues);
  };
  const onReset = () => change(defaultsOf(config));
  const optionProps = {
    options,
    values,
    onChange: (id: string, value: OptionValue) => {
      setSaid('');
      change({ ...values, [id]: value });
    },
  };
  const hasPanel = isDesktop && options.length >= PANEL_MIN_OPTIONS;
  const files = made.flatMap((m) => m.files);
  const shown = open.find((s) => s.id === selected);

  return (
    <section
      aria-label={`${config.toolName} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={status}
    >
      <div className="cdt-card">
        <div
          role="group"
          aria-label="PDF actions"
          className="flex flex-wrap items-center gap-sm bg-surface-secondary p-sm"
        >
          <ChooseButton
            label="Choose PDF"
            accept={PDF_ACCEPT}
            multiple
            onFiles={(list) => void add(list)}
            buttonRef={choose}
          />
          <ToolbarButton
            variant="secondary"
            iconOnPhone
            icon="download"
            disabled={status !== 'success'}
            reason={made.length === 0 ? 'no file yet' : 'the files are being made'}
            onClick={() => void saveFiles(files, config.zipName)}
          >
            {files.length > 1 ? 'Download all (ZIP)' : 'Download'}
          </ToolbarButton>
          {open.length > 0 && (
            <OpenFilesIn
              toolName={config.toolName}
              files={files}
              disabled={status !== 'success'}
              reason={made.length === 0 ? 'no file yet' : 'the files are being made'}
            />
          )}
          {/* On a phone it makes room for Open in. */}
          {(isDesktop || sources.length === 0) && (
            <ToolbarButton
              iconOnPhone
              icon="description"
              onClick={() => {
                if (config.sampleValues) change({ ...values, ...config.sampleValues });
                setReading((n) => n + 1);
                void samplePdf({ password: config.samplePassword, form: config.sampleHasForm })
                  .then((file) => add([file], config.samplePassword))
                  .finally(() => setReading((n) => n - 1));
              }}
            >
              Sample
            </ToolbarButton>
          )}
          <ToolbarButton
            iconOnPhone
            icon="delete"
            disabled={sources.length === 0}
            reason="the list is empty"
            onClick={clear}
          >
            Clear
          </ToolbarButton>
          {isDesktop && !hasPanel && options.length > 0 && (
            <span className="ml-auto">
              <ResetOptions options={options} values={values} onReset={onReset} />
            </span>
          )}
        </div>
        {!hasPanel && options.length > 0 && (
          <div className="bg-surface-secondary">
            {isDesktop ? (
              <OptionsBar {...optionProps} />
            ) : (
              <SettingsSheet {...optionProps} onReset={onReset} />
            )}
          </div>
        )}
        <div className="flex">
          <div className="cdt-stack">
            {notice && <Message tone="warning" role="alert" title={notice} />}
            <Announcer message={said} />
            <DropArea onFiles={(list) => void add(list)}>
              {sources.length === 0 ? (
                <PdfHint several />
              ) : (
                <>
                  <ul
                    aria-label="Files"
                    className="flex max-h-80 flex-col divide-y divide-border overflow-y-auto border-b border-border"
                  >
                    {sources.map((source) => (
                      <Row
                        key={source.id}
                        source={source}
                        result={waiting ? undefined : results[source.id]}
                        isPending={pending.some((p) => p.id === source.id)}
                        waiting={waiting}
                        progress={next?.id === source.id ? progress : null}
                        canSelect={open.length > 1}
                        isSelected={selected === source.id && open.length > 1}
                        zipName={config.zipName}
                        onSelect={() => setSelected(source.id)}
                        onRemove={() => remove(source.id)}
                        onPassword={(password) => unlock(source, password)}
                      />
                    ))}
                  </ul>
                  {shown && (
                    <Preview
                      key={shown.id}
                      source={shown}
                      result={waiting ? undefined : results[shown.id]}
                    />
                  )}
                </>
              )}
            </DropArea>
          </div>
          {hasPanel && <OptionsPanel {...optionProps} onReset={onReset} />}
        </div>
      </div>
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}

function summaryOf(source: PdfSource, made: MadePdf): string {
  if (made.summary) return made.summary;
  const size = sizeOf(made);
  const name = made.files.length === 1 ? made.files[0]?.name : `${made.files.length} files`;
  return `${name}: ${formatFileSize(size)} (${describeChange(source.bytes.length, size)})`;
}

function Row(props: {
  source: PdfSource;
  result: Result | undefined;
  isPending: boolean;
  waiting: string | null;
  progress: { done: number; total: number } | null;
  isSelected: boolean;
  canSelect: boolean;
  zipName: string;
  onSelect: () => void;
  onRemove: () => void;
  onPassword: (password: string) => Promise<void>;
}) {
  const { source, result, isPending, waiting, progress } = props;
  const made = result && 'made' in result ? result.made : null;
  const problem = source.problem ?? (result && 'problem' in result ? result.problem : null);
  return (
    <li
      className={`flex flex-wrap items-center gap-x-md gap-y-xs px-md py-sm ${props.isSelected ? 'bg-surface-secondary' : ''}`}
      data-pdf-row
    >
      <div className="flex min-w-[min(100%,14rem)] flex-1 flex-col gap-xs">
        <span className="text-label-lg wrap-anywhere text-on-surface">{source.name}</span>
        <span className="text-body-sm text-on-surface-secondary">
          {source.view && `${pageCount(source.view)}, `}
          {source.bytes.length > 0 && formatFileSize(source.bytes.length)}
        </span>
        {problem && !isPending && (
          <span className="text-body-sm text-error-fg" role="alert">
            {problem}
          </span>
        )}
        {source.isLocked && (
          <>
            {!problem && (
              <span className="text-body-sm text-on-surface">
                This PDF is locked. Type its password to open it.
              </span>
            )}
            <PasswordForm source={source} onSubmit={props.onPassword} />
          </>
        )}
        {source.view && (isPending || made || waiting) && (
          <span className="text-body-sm text-on-surface" data-pdf-result>
            {waiting ??
              (isPending || !made
                ? progress && progress.total > 1
                  ? `Working… ${progress.done} of ${progress.total}`
                  : 'Working…'
                : summaryOf(source, made))}
          </span>
        )}
        {!isPending &&
          made?.notes?.map((note) => (
            <span key={note} className="text-body-sm text-on-surface-secondary">
              {note}
            </span>
          ))}
      </div>
      <div className="flex items-center gap-xs">
        {source.view && props.canSelect && (
          <button
            type="button"
            className={buttonClass('ghost', 'sm')}
            aria-pressed={props.isSelected}
            aria-label={`Show ${source.name}`}
            onClick={props.onSelect}
          >
            Show
          </button>
        )}
        {made && !isPending && (
          <button
            type="button"
            className={buttonClass('ghost', 'sm')}
            aria-label={`Download the result of ${source.name}`}
            onClick={() => void saveFiles(made.files, props.zipName)}
          >
            <Icon name="download" size={16} />
          </button>
        )}
        <button
          type="button"
          className={buttonClass('ghost', 'sm')}
          aria-label={`Remove ${source.name}`}
          onClick={props.onRemove}
        >
          <Icon name="close" size={16} />
        </button>
      </div>
    </li>
  );
}

/** Opens a finished PDF for the preview, and closes it when the next one is there. */
function useResultView(made: MadePdf | null): PDFDocumentProxy | null {
  const [view, setView] = useState<{ made: MadePdf; view: PDFDocumentProxy } | null>(null);
  useEffect(() => {
    if (made?.preview !== 'pdf' || !made.files[0]) return;
    let isGone = false;
    let opened: PDFDocumentProxy | undefined;
    void made.files[0].blob
      .arrayBuffer()
      .then((buffer) => viewPdf({ bytes: new Uint8Array(buffer), password: made.password }))
      .then(
        (proxy) => {
          opened = proxy;
          if (isGone) closeView(proxy);
          else setView({ made, view: proxy });
        },
        () => undefined, // The original is shown instead.
      );
    return () => {
      isGone = true;
      closeView(opened);
    };
  }, [made]);
  return view && view.made === made ? view.view : null;
}

function Preview({ source, result }: { source: OpenPdf; result: Result | undefined }) {
  const [showOriginal, setShowOriginal] = useState(false);
  const [wanted, setPage] = useState(1);
  const [text, setText] = useState('');
  const made = result && 'made' in result ? result.made : null;
  const view = useResultView(made);
  const hasResult = made !== null && made.preview !== 'none';
  const isOriginal = showOriginal || !hasResult || (made.preview === 'pdf' && !view);
  const count = isOriginal
    ? source.view.numPages
    : made.preview === 'images'
      ? made.files.length
      : (view?.numPages ?? 1);
  const page = Math.min(wanted, count);
  const file = made?.files[page - 1];
  const isText = !isOriginal && made.preview === 'text';
  useEffect(() => {
    if (made?.preview !== 'text') return;
    let isGone = false;
    void made.files[0]?.blob.text().then((content) => {
      if (!isGone) setText(content);
    });
    return () => {
      isGone = true;
    };
  }, [made]);
  const button = (label: string, on: boolean) => (
    <button
      type="button"
      className={buttonClass('ghost', 'sm')}
      aria-pressed={showOriginal === on}
      onClick={() => setShowOriginal(on)}
    >
      {label}
    </button>
  );
  return (
    <div className="flex flex-1 flex-col gap-sm p-md" data-pdf-preview>
      <div className="flex flex-wrap items-center justify-between gap-sm">
        {hasResult ? (
          <div role="group" aria-label="Preview" className="flex flex-wrap items-center gap-xs">
            {button('Result', false)}
            {button('Original', true)}
          </div>
        ) : (
          <span />
        )}
        {count > 1 && !isText && <PageButtons page={page} count={count} onChange={setPage} />}
      </div>
      {isText ? (
        <pre
          // Scrolls, so it must be reachable by keyboard.
          // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
          tabIndex={0}
          aria-label="Text of the PDF"
          role="region"
          className="h-96 overflow-auto rounded-sm border border-border-input bg-editor p-md font-mono text-mono-sm wrap-anywhere whitespace-pre-wrap text-on-surface"
          data-pdf-text
        >
          {text}
        </pre>
      ) : (
        <div className="flex h-96 items-center justify-center rounded-sm border border-border-input bg-surface-secondary p-sm sm:h-[min(70dvh,40rem)]">
          {!isOriginal && made.preview === 'images' && file ? (
            <BlobPreview file={file.blob} alt={file.name} />
          ) : (
            <PageCanvas
              view={isOriginal || !view ? source.view : view}
              page={page}
              side={PREVIEW_SIDE}
              label={`Page ${page} of ${isOriginal ? source.name : 'the result'}`}
            />
          )}
        </div>
      )}
    </div>
  );
}
