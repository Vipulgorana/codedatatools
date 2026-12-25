/** Puts whole PDFs, or some of their pages, one after the other into a new file (ADR-079). */
import { useEffect, useRef, useState } from 'react';
import { buttonClass } from '../../components/ui/variants';
import { formatFileSize } from '../../engines/image-output';
import { MAX_MERGE_FILES, planMerge } from '../../engines/pdf-merge';
import { baseName, MAX_PDF_BYTES, plural } from '../../engines/pdf-shared';
import { recallOptions, rememberOptions } from '../../workspace/remembered-options';
import { Icon } from './Icon';
import { useProvidedFiles } from './hooks';
import { saveBlob } from './imageCanvas';
import { type Deliver, isDownload, OpenFilesIn } from './OpenFilesIn';
import { ChooseButton, DropArea } from './ImageInput';
import { OptionsBar, type OptionField } from './OptionsBar';
import { Announcer, Message, StatusRegion, ToolbarButton, WorkspaceFooter } from './parts';
import { PDF_ACCEPT, pdfBlob, pdfMessage, runPdf, samplePdf } from './pdfFiles';
import {
  isOpen,
  openSource,
  pageCount,
  PageThumb,
  PasswordForm,
  PdfHint,
  readSource,
  sourceFile,
  useClosing,
  type PdfSource,
} from './PdfParts';

const OPTIONS: readonly OptionField[] = [
  {
    type: 'checkbox',
    id: 'bookmarks',
    label: 'Bookmark for each file',
    hint: 'Readers show the file names as a list next to the pages.',
    default: true,
  },
];

export function PdfMerger({ name }: { name: string }) {
  const [sources, setSources] = useState<PdfSource[]>([]);
  const [ranges, setRanges] = useState<Readonly<Record<number, string>>>({});
  const [values, setValues] = useState(() => recallOptions('merge-pdf', OPTIONS));
  const [problem, setProblem] = useState('');
  const [said, setSaid] = useState('');
  const [busy, setBusy] = useState(false);
  const choose = useRef<HTMLButtonElement>(null);
  const run = useRef<AbortController | null>(null);
  useClosing(sources);
  useProvidedFiles(() => sources.map(sourceFile));
  useEffect(() => () => run.current?.abort(), []);

  const open = sources.filter(isOpen);
  const plan = planMerge(
    open.map((s) => ({ name: s.name, count: s.view.numPages, pages: ranges[s.id] ?? '' })),
  );
  const badPart = plan.ok ? undefined : open[plan.part]?.id;

  async function add(files: readonly File[]) {
    if (busy) return;
    setProblem('');
    setSaid('');
    const room = MAX_MERGE_FILES - sources.length;
    if (files.length > room)
      setProblem(`Up to ${MAX_MERGE_FILES} files can be merged. The others were left out.`);
    for (const file of files.slice(0, room)) {
      const source = await readSource(file, MAX_PDF_BYTES);
      setSources((s) => [...s, source]);
    }
  }
  async function unlock(source: PdfSource, password: string) {
    const opened = await openSource(source, password);
    setSources((list) => list.map((s) => (s.id === source.id ? opened : s)));
    if (isOpen(opened)) choose.current?.focus();
  }
  function move(index: number, by: -1 | 1) {
    const [item, other] = [sources[index], sources[index + by]];
    if (!item || !other) return;
    const list = [...sources];
    [list[index], list[index + by]] = [other, item];
    setSources(list);
    setSaid(`${item.name} is now number ${index + by + 1}`);
  }
  function clear() {
    setSources([]);
    setRanges({});
    setProblem('');
    setSaid('');
    choose.current?.focus();
  }
  async function merge(deliver: Deliver = saveBlob) {
    if (!plan.ok || busy) return;
    const stop = new AbortController();
    run.current = stop;
    setBusy(true);
    setProblem('');
    setSaid('');
    try {
      const { files, info } = await runPdf(
        {
          task: 'assemble',
          files: open.map(({ bytes, password }) => ({ bytes, password })),
          picks: plan.picks,
          ...(values['bookmarks'] === true && open.length > 1
            ? { bookmarkNames: open.map((s) => baseName(s.name)) }
            : {}),
        },
        stop.signal,
      );
      const blob = pdfBlob(files[0] as Uint8Array<ArrayBuffer>);
      deliver(blob, 'merged.pdf');
      if (!isDownload(deliver)) return;
      setSaid(
        `Downloaded merged.pdf with ${plural(info.pages, 'page')}, ${formatFileSize(blob.size)}.${
          info.isSigned ? ' Digital signatures of the old files are no longer valid in it.' : ''
        }`,
      );
    } catch (error) {
      if (!stop.signal.aborted) setProblem(pdfMessage(error));
    } finally {
      setBusy(false);
    }
  }

  const canMerge = open.length > 0 && open.length === sources.length && plan.ok;
  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={
        busy
          ? 'running'
          : sources.length === 0
            ? problem
              ? 'invalid'
              : 'empty'
            : canMerge
              ? 'success'
              : 'invalid'
      }
    >
      <div className="cdt-card">
        <div
          role="group"
          aria-label="PDF actions"
          className="flex flex-wrap items-center gap-sm bg-surface-secondary p-sm"
        >
          <ChooseButton
            label={sources.length > 0 ? 'Add PDFs' : 'Choose PDFs'}
            accept={PDF_ACCEPT}
            multiple
            onFiles={(files) => void add(files)}
            buttonRef={choose}
          />
          <ToolbarButton
            variant="secondary"
            icon="download"
            disabled={!canMerge || busy}
            reason={
              busy
                ? 'the PDF is being made'
                : sources.length > 0
                  ? 'a file below needs your attention'
                  : 'no file yet'
            }
            onClick={() => void merge()}
          >
            <span className="max-[22.5rem]:sr-only">
              Merge<span className="max-sm:sr-only"> and download</span>
            </span>
          </ToolbarButton>
          {open.length > 0 && (
            <OpenFilesIn
              toolName={name}
              make={(deliver) => void merge(deliver)}
              disabled={!canMerge || busy}
              reason={busy ? 'the PDF is being made' : 'a file below needs your attention'}
            />
          )}
          {sources.length === 0 ? (
            <ToolbarButton
              iconOnPhone
              icon="description"
              onClick={() => {
                choose.current?.focus();
                void samplePdf().then((file) =>
                  add([file, new File([file], 'trip-report-copy.pdf', { type: file.type })]),
                );
              }}
            >
              Sample
            </ToolbarButton>
          ) : (
            <ToolbarButton iconOnPhone icon="delete" disabled={busy} onClick={clear}>
              Clear
            </ToolbarButton>
          )}
        </div>
        <div className="bg-surface-secondary">
          <OptionsBar
            options={OPTIONS}
            values={values}
            onChange={(id, value) => {
              const next = { ...values, [id]: value };
              setValues(next);
              rememberOptions('merge-pdf', OPTIONS, next);
            }}
          />
        </div>
        <div className="cdt-stack">
          {problem && <Message tone="error" role="alert" title={problem} />}
          <Announcer message={said} />
          <StatusRegion>{busy && <Message tone="info" title="Merging…" />}</StatusRegion>
          {!busy && said.startsWith('Downloaded') && <Message tone="success" title={said} />}
          <DropArea onFiles={(files) => void add(files)}>
            {sources.length === 0 ? (
              <PdfHint several />
            ) : (
              <ol aria-label="Files" className="flex flex-col divide-y divide-border">
                {sources.map((source, index) => (
                  <FileRow
                    key={source.id}
                    source={source}
                    number={index + 1}
                    isLast={index === sources.length - 1}
                    isBusy={busy}
                    range={ranges[source.id] ?? ''}
                    rangeProblem={!plan.ok && badPart === source.id ? plan.message : null}
                    start={
                      plan.ok ? plan.starts[open.findIndex((s) => s.id === source.id)] : undefined
                    }
                    onRange={(text) => setRanges({ ...ranges, [source.id]: text })}
                    onPassword={(password) => unlock(source, password)}
                    onMove={(by) => move(index, by)}
                    onRemove={() => {
                      setSources(sources.filter((s) => s.id !== source.id));
                      setSaid(`Removed ${source.name}`);
                      choose.current?.focus();
                    }}
                  />
                ))}
              </ol>
            )}
          </DropArea>
        </div>
      </div>
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}

function FileRow(props: {
  source: PdfSource;
  number: number;
  isLast: boolean;
  isBusy: boolean;
  range: string;
  rangeProblem: string | null;
  /** The page of the new file on which this one starts. */
  start: number | undefined;
  onRange: (text: string) => void;
  onPassword: (password: string) => Promise<void>;
  onMove: (by: -1 | 1) => void;
  onRemove: () => void;
}) {
  const { source, number, start, rangeProblem } = props;
  const tool = (
    label: string,
    icon: 'arrow_back' | 'arrow_forward' | 'close',
    act: () => void,
    off = false,
  ) => (
    <button
      type="button"
      className={buttonClass('ghost', 'sm')}
      aria-label={label}
      aria-disabled={off || props.isBusy ? 'true' : undefined}
      onClick={() => {
        if (!off && !props.isBusy) act();
      }}
    >
      <Icon name={icon} size={16} className={icon === 'close' ? '' : 'rotate-90'} />
    </button>
  );
  return (
    <li className="flex flex-wrap items-center gap-md px-md py-sm" data-pdf-row>
      {source.view && (
        <div className="w-24 shrink-0 [&>span]:h-28">
          <PageThumb view={source.view} page={1} label={`First page of ${source.name}`} />
        </div>
      )}
      <div className="flex min-w-[min(100%,12rem)] flex-1 flex-col gap-xs">
        <p className="text-label-lg wrap-anywhere text-on-surface">
          {number}. {source.name}
        </p>
        <p className="text-body-sm text-on-surface-secondary">
          {source.view && `${pageCount(source.view)}, `}
          {source.bytes.length > 0 && formatFileSize(source.bytes.length)}
          {start !== undefined && number > 1 && `, starts on page ${start}`}
        </p>
        {source.problem && (
          <p className="text-body-sm text-error-fg" role="alert">
            {source.problem}
          </p>
        )}
        {source.isLocked && (
          <>
            {!source.problem && (
              <p className="text-body-sm text-on-surface">
                This PDF is locked. Type its password to open it.
              </p>
            )}
            <PasswordForm source={source} onSubmit={props.onPassword} />
          </>
        )}
        {source.view && (
          <label className="inline-flex flex-wrap items-center gap-sm text-label-md text-on-surface">
            <span>
              Pages<span className="sr-only"> of {source.name}</span>
            </span>
            <input
              type="text"
              className="cdt-field w-32 font-mono"
              placeholder="All"
              value={props.range}
              aria-invalid={rangeProblem ? true : undefined}
              onChange={(e) => props.onRange(e.target.value)}
            />
          </label>
        )}
        {rangeProblem && (
          <p className="text-body-sm text-error-fg" role="alert">
            {rangeProblem}
          </p>
        )}
      </div>
      <div className="flex items-center gap-xs">
        {tool(`Move ${source.name} up`, 'arrow_back', () => props.onMove(-1), number === 1)}
        {tool(`Move ${source.name} down`, 'arrow_forward', () => props.onMove(1), props.isLast)}
        {tool(`Remove ${source.name}`, 'close', props.onRemove)}
      </div>
    </li>
  );
}
