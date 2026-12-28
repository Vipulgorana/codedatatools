/**
 * Shared workspace for tools that turn image files into other image files (`template: 'image'`,
 * ADR-062). Files are handled one after the other, and again when a setting changes. The original
 * files stay in memory only.
 */
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import { buttonClass } from '../../components/ui/variants';
import {
  describeChange,
  formatFileSize,
  MAX_IMAGE_FILES,
  uniqueNames,
} from '../../engines/image-output';
import { describeImage, type ImageInfo } from '../../engines/image-shared';
import { buildZip } from '../../engines/zip-store';
import type { IconName } from '../../icons/material-symbols';
import { useMediaQuery, useProvidedFiles } from './hooks';
import { recallOptions, rememberOptions } from '../../workspace/remembered-options';
import { Icon } from './Icon';
import { ChooseButton, DropArea, DropHint } from './ImageInput';
import { ImageProblem, readImage, sampleImage, saveBlob, type ReadImage } from './imageCanvas';
import { BeforeAfter, BlobPreview, loadRasterImage } from './ImagePreview';
import { asFile, OpenFilesIn } from './OpenFilesIn';
import {
  OptionsList,
  ResetOptions,
  SettingsSheet,
  type OptionField,
  type OptionValue,
} from './OptionsBar';
import { Announcer, Message, ToolbarButton, WorkspaceFooter } from './parts';

export type ImageValues = Record<string, OptionValue>;

export interface ImageJob extends ReadImage {
  name: string;
  image: HTMLImageElement;
  values: ImageValues;
  signal: AbortSignal;
}
export interface MadeImage {
  file: Blob;
  name: string;
  width: number;
  height: number;
  notes?: readonly string[];
}

export interface ImageBatchConfig {
  toolName: string;
  /** Under this ID the browser keeps the settings. */
  toolId: string;
  icon: IconName;
  maxBytes: number;
  /** Names the ZIP file, for example "converted-images". */
  zipName: string;
  /** May depend on the values, for example to hide a field that has no effect. */
  options: (values: ImageValues) => readonly OptionField[];
  process: (job: ImageJob) => Promise<MadeImage>;
  /** A picture that shows this tool better than the common sample does. */
  sample?: () => Promise<File>;
}

interface Source {
  id: number;
  name: string;
  size: number;
  read?: ReadImage;
  problem?: string;
}
type Result = { key: string } & ({ made: MadeImage } | { problem: string });

const defaultsOf = (config: ImageBatchConfig): ImageValues => {
  const values: ImageValues = {};
  // Options can appear when others change, so their defaults are read twice.
  for (let i = 0; i < 2; i++) for (const o of config.options(values)) values[o.id] ??= o.default;
  return values;
};

const firstValues = (config: ImageBatchConfig): ImageValues => {
  let values = defaultsOf(config);
  for (let i = 0; i < 2; i++)
    values = { ...values, ...recallOptions(config.toolId, config.options(values)) };
  return values;
};

/** Results kept so that going back to an earlier choice needs no new work. */
const MAX_KEPT = 60;

const messageOf = (error: unknown) =>
  error instanceof ImageProblem
    ? error.message
    : 'Your browser could not read this image. The file may be damaged.';

export function ImageBatchWorkspace({ config }: { config: ImageBatchConfig }) {
  const [sources, setSources] = useState<Source[]>([]);
  const [results, setResults] = useState<Readonly<Record<number, Result>>>({});
  const [values, setValues] = useState<ImageValues>(() => firstValues(config));
  const [selected, setSelected] = useState<number | null>(null);
  const [preview, setPreview] = useState<PreviewMode>('result');
  const [notice, setNotice] = useState('');
  const [said, setSaid] = useState('');
  const nextId = useRef(1);
  const kept = useRef(new Map<string, Result>());
  /** Only typing waits for the next key; a choice from a list starts at once. */
  const typing = useRef(false);
  const choose = useRef<HTMLButtonElement>(null);
  const refocus = useRef(false);
  const isDesktop = useMediaQuery('(min-width: 1024px)');

  const options = config.options(values);
  const key = JSON.stringify(options.map((o) => values[o.id] ?? o.default));
  const readable = sources.filter((s) => s.read);
  const pending = readable.filter((s) => results[s.id]?.key !== key);
  const made = readable.flatMap((s) => {
    const result = results[s.id];
    return result && 'made' in result ? [{ id: s.id, ...result.made }] : [];
  });
  const status =
    sources.length === 0
      ? 'empty'
      : pending.length > 0
        ? 'running'
        : made.length > 0
          ? 'success'
          : 'invalid';

  useProvidedFiles(() => sources.flatMap((s) => (s.read ? [asFile(s.read.file, s.name)] : [])));

  const finish = useEffectEvent((source: Source, result: Result) => {
    setResults((r) => ({ ...r, [source.id]: result }));
    if (pending.length === 1)
      setSaid(`${readable.length} ${readable.length === 1 ? 'image' : 'images'} ready`);
  });

  const processNext = useEffectEvent(async (source: Source, signal: AbortSignal) => {
    const read = source.read as ReadImage;
    let result: Result;
    try {
      const image = await loadRasterImage(read.file);
      const all = { ...Object.fromEntries(options.map((o) => [o.id, o.default])), ...values };
      const file = await config.process({ ...read, name: source.name, image, values: all, signal });
      result = { key, made: file };
    } catch (error) {
      result = { key, problem: messageOf(error) };
    }
    if (signal.aborted) return;
    // A failure is not kept: the browser may manage it at the next try.
    if ('made' in result) {
      kept.current.set(`${source.id} ${key}`, result);
      const oldest = kept.current.keys().next().value;
      if (kept.current.size > MAX_KEPT && oldest !== undefined) kept.current.delete(oldest);
    }
    finish(source, result);
  });

  const next = pending[0];
  const nextIdPending = next?.id;
  useEffect(() => {
    if (nextIdPending === undefined) return;
    const stop = new AbortController();
    const source = next as Source;
    const before = kept.current.get(`${source.id} ${key}`);
    // A short pause, so that typing a number does not start a run for every digit.
    const timer = window.setTimeout(
      () => (before ? finish(source, before) : void processNext(source, stop.signal)),
      typing.current && !before ? 300 : 0,
    );
    return () => {
      stop.abort();
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `next` changes with every render
  }, [nextIdPending, key]);

  // The button is drawn elsewhere once the list is empty, so focus it after that.
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    choose.current?.focus();
  }, [sources]);

  async function add(files: readonly File[]) {
    setNotice('');
    setSaid('');
    const room = MAX_IMAGE_FILES - sources.length;
    if (files.length > room)
      setNotice(`Up to ${MAX_IMAGE_FILES} images fit in the list. The others were left out.`);
    for (const file of files.slice(0, room)) {
      const source: Source = {
        id: nextId.current++,
        name: file.name || 'pasted-image',
        size: file.size,
      };
      try {
        source.read = await readImage(file, config.maxBytes);
      } catch (error) {
        source.problem = messageOf(error);
      }
      // The first image moves the button from the box to the column; focus goes with it.
      if (choose.current && document.activeElement === choose.current) refocus.current = true;
      setSources((s) => [...s, source]);
      if (source.read) setSelected((id) => id ?? source.id);
    }
  }
  function remove(id: number) {
    const left = sources.filter((s) => s.id !== id);
    setSources(left);
    for (const at of kept.current.keys()) if (at.startsWith(`${id} `)) kept.current.delete(at);
    if (selected === id) setSelected(left.find((s) => s.read)?.id ?? null);
    refocus.current = true;
  }
  function clear() {
    kept.current.clear();
    setSources([]);
    setResults({});
    setSelected(null);
    setNotice('');
    setSaid('');
    refocus.current = true;
  }
  async function downloadAll() {
    const [only] = made;
    if (!only) return;
    if (made.length === 1) return saveBlob(only.file, only.name);
    const names = uniqueNames(made.map((m) => m.name));
    const entries = await Promise.all(
      made.map(async (m, i) => ({
        name: names[i] as string,
        bytes: new Uint8Array(await m.file.arrayBuffer()),
      })),
    );
    const parts = buildZip(entries, new Date()) as Uint8Array<ArrayBuffer>[];
    saveBlob(new Blob(parts, { type: 'application/zip' }), `${config.zipName}.zip`);
  }

  const change = (next: ImageValues) => {
    setValues(next);
    rememberOptions(config.toolId, config.options(next), next);
  };
  const onChange = (id: string, value: OptionValue) => {
    setSaid('');
    typing.current = options.find((o) => o.id === id)?.type === 'number';
    change({ ...values, [id]: value });
  };
  const onReset = () => {
    typing.current = false;
    change(defaultsOf(config));
  };
  const optionProps = { options, values, onChange };
  const waiting = made.length === 0 ? 'no image yet' : 'the images are being made';
  const shown = readable.find((s) => s.id === selected);
  const empty = sources.length === 0;
  const before = readable.reduce((sum, s) => sum + s.size, 0);
  const after = made.reduce((sum, m) => sum + m.file.size, 0);
  const saved = before > 0 ? Math.round((1 - after / before) * 100) : 0;
  const headline =
    pending.length > 0
      ? readable.length > 1
        ? `Working… ${readable.length - pending.length + 1} of ${readable.length}`
        : 'Working…'
      : made.length === 0
        ? 'Nothing to download'
        : saved >= 5
          ? `${saved}% smaller`
          : made.length === 1
            ? 'Ready'
            : `${made.length} images ready`;

  const chooseButton = (
    <ChooseButton
      label="Choose images"
      multiple
      onFiles={(files) => void add(files)}
      buttonRef={choose}
    />
  );
  const sampleButton = (
    <ToolbarButton
      icon="image"
      onClick={() => void (config.sample ?? sampleImage)().then((file) => add([file]))}
    >
      Sample
    </ToolbarButton>
  );

  return (
    <section
      aria-label={`${config.toolName} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={status}
    >
      <div className="cdt-studio" data-empty={empty || undefined}>
        <div className="cdt-studio-stage">
          {notice && <Message tone="warning" role="alert" title={notice} />}
          <Announcer message={said} />
          {!empty && (
            <div className="cdt-studio-result" data-working={pending.length > 0 || undefined}>
              <p className="flex min-w-0 flex-1 flex-col">
                <span className="text-headline-md text-on-surface">{headline}</span>
                {made.length > 0 && pending.length === 0 && (
                  <span className="text-body-sm text-on-surface-secondary">
                    {formatFileSize(before)} → {formatFileSize(after)}
                  </span>
                )}
              </p>
              <span className="cdt-studio-main">
                <ToolbarButton
                  variant="secondary"
                  icon="download"
                  disabled={status !== 'success'}
                  reason={waiting}
                  onClick={() => void downloadAll()}
                >
                  {made.length > 1 ? 'Download all (ZIP)' : 'Download'}
                </ToolbarButton>
              </span>
              {pending.length > 0 && (
                <progress aria-label="Making the images" className="h-1 w-full accent-primary" />
              )}
            </div>
          )}
          <DropArea onFiles={(files) => void add(files)}>
            {empty ? (
              <>
                <DropHint several />
                {/* In the middle of the box, so that a short laptop screen shows it. */}
                <div className="flex flex-wrap items-center justify-center gap-sm px-md pb-lg">
                  {chooseButton}
                  {sampleButton}
                </div>
              </>
            ) : (
              <>
                {shown?.read && (
                  <Compare
                    name={shown.name}
                    original={shown.read}
                    result={results[shown.id]}
                    mode={preview}
                    setMode={setPreview}
                  />
                )}
                <ul
                  aria-label="Images"
                  className="flex max-h-80 flex-col divide-y divide-border overflow-y-auto"
                >
                  {sources.map((source) => (
                    <Row
                      key={source.id}
                      source={source}
                      result={results[source.id]}
                      isPending={pending.includes(source)}
                      isSelected={selected === source.id && readable.length > 1}
                      canSelect={readable.length > 1}
                      onSelect={() => setSelected(source.id)}
                      onRemove={() => remove(source.id)}
                    />
                  ))}
                </ul>
              </>
            )}
          </DropArea>
        </div>
        <div className="cdt-studio-side">
          {/* First, so that they stay where they are when images arrive. */}
          {options.length > 0 &&
            (isDesktop || options.some((o) => o.type === 'select' && o.cards) ? (
              <div role="group" aria-label="Options" className="cdt-studio-options">
                <OptionsList {...optionProps} />
                {options.some((o) => values[o.id] !== o.default) && (
                  <span className="px-xs">
                    <ResetOptions
                      options={options}
                      values={values}
                      onReset={() => {
                        onReset();
                        choose.current?.focus(); // the button goes away
                      }}
                    />
                  </span>
                )}
              </div>
            ) : (
              <div className="cdt-studio-options">
                <SettingsSheet {...optionProps} onReset={onReset} />
              </div>
            ))}
          <div role="group" aria-label="Image actions" className="cdt-studio-actions">
            {!empty && chooseButton}
            {readable.length > 0 && (
              <OpenFilesIn
                toolName={config.toolName}
                files={made.map((m) => ({ blob: m.file, name: m.name }))}
                disabled={status !== 'success'}
                reason={waiting}
              />
            )}
            {/* On a phone it makes room for Open in. */}
            {!empty && isDesktop && sampleButton}
            <ToolbarButton
              icon="delete"
              disabled={empty}
              reason="the list is empty"
              onClick={clear}
            >
              Clear
            </ToolbarButton>
          </div>
        </div>
      </div>
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}

type PreviewMode = 'result' | 'original' | 'compare';

const pixels = (width: number, height: number) =>
  `${width.toLocaleString('en-US')} × ${height.toLocaleString('en-US')} px`;

function Row(props: {
  source: Source;
  result: Result | undefined;
  isPending: boolean;
  isSelected: boolean;
  canSelect: boolean;
  onSelect: () => void;
  onRemove: () => void;
}) {
  const { source, result, isPending } = props;
  const made = result && 'made' in result ? result.made : null;
  const problem = source.problem ?? (result && 'problem' in result ? result.problem : null);
  const info: ImageInfo | undefined = source.read?.info;
  return (
    <li
      className={`flex flex-wrap items-center gap-x-md gap-y-xs px-md py-sm ${props.isSelected ? 'bg-surface-secondary' : ''}`}
      data-image-row
    >
      <div className="flex min-w-[min(100%,14rem)] flex-1 flex-col">
        <span className="text-label-lg wrap-anywhere text-on-surface">{source.name}</span>
        <span className="text-body-sm text-on-surface-secondary">
          {info && `${describeImage(info)}, `}
          {formatFileSize(source.size)}
        </span>
        {problem && !isPending ? (
          <span className="text-body-sm text-error-fg" role="alert">
            {problem}
          </span>
        ) : (
          <span className="text-body-sm text-on-surface" data-image-result>
            {isPending || !made
              ? 'Working…'
              : `${made.name}: ${pixels(made.width, made.height)}, ${formatFileSize(made.file.size)} (${describeChange(source.size, made.file.size)})`}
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
        {source.read && props.canSelect && (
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
            aria-label={`Download ${made.name}`}
            onClick={() => saveBlob(made.file, made.name)}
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

function Compare(props: {
  name: string;
  original: ReadImage;
  result: Result | undefined;
  mode: PreviewMode;
  setMode: (mode: PreviewMode) => void;
}) {
  const { original, result, mode, setMode } = props;
  const made = result && 'made' in result ? result.made : null;
  const isOriginal = mode === 'original' || !made;
  // A divider only makes sense when both pictures have the same proportions (not after a crop).
  const width = original.info.width ?? 0;
  const height = original.info.height ?? 0;
  const comparable =
    made !== null &&
    width > 0 &&
    Math.abs(made.width * height - made.height * width) <= 0.01 * made.width * height;
  const shown = mode === 'compare' && !comparable ? 'result' : mode;
  const button = (label: string, value: PreviewMode): ReactNode => (
    <button type="button" aria-pressed={shown === value} onClick={() => setMode(value)}>
      {label}
    </button>
  );
  return (
    <div className="flex flex-1 flex-col gap-sm p-md">
      <div role="group" aria-label="Preview" className="cdt-segmented">
        {button('Result', 'result')}
        {button('Original', 'original')}
        {comparable && button('Before / after', 'compare')}
      </div>
      <div className="flex h-64 flex-col items-center justify-center gap-sm rounded-lg bg-image-checker p-sm sm:h-[min(56dvh,30rem)]">
        {shown === 'compare' && made ? (
          <BeforeAfter
            key={made.name}
            before={original.file}
            after={made.file}
            beforeAlt={`Original: ${props.name}`}
            afterAlt={`Result: ${made.name}`}
            width={made.width}
            height={made.height}
          />
        ) : (
          <BlobPreview
            file={isOriginal ? original.file : made.file}
            alt={isOriginal ? `Original: ${props.name}` : `Result: ${made.name}`}
          />
        )}
      </div>
    </div>
  );
}
