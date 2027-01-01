/** For tools that make something out of a list of images, or cut one up: join, split, animate. */
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { buttonClass } from '../../components/ui/variants';
import { formatFileSize, uniqueNames } from '../../engines/image-output';
import { buildZip } from '../../engines/zip-store';
import type { IconName } from '../../icons/material-symbols';
import { recallOptions, rememberOptions } from '../../workspace/remembered-options';
import { saveBlob } from '../../workspace/deliver';
import { useMediaQuery, useRoomy, useProvidedFiles } from './hooks';
import { Icon } from './Icon';
import { ChooseButton, DropArea, DropHint, NoUpload } from './ImageInput';
import { ImageProblem, readImage, sampleImage } from './imageCanvas';
import { BlobPreview, loadRasterImage } from './ImagePreview';
import { asFile, OpenFilesIn } from './OpenFilesIn';
import {
  OptionsList,
  ResetOptions,
  SettingsSheet,
  type OptionField,
  type OptionValue,
} from './OptionsBar';
import { Announcer, Message, StatusRegion, ToolbarButton, WorkspaceFooter } from './parts';

export interface ListImage {
  id: number;
  name: string;
  file: Blob;
  image: HTMLImageElement;
}
export interface Made {
  files: { name: string; file: Blob }[];
  /** Shown below the list. */
  preview: Blob;
  notes: readonly string[];
}

export interface ImageListConfig {
  toolName: string;
  toolId: string;
  icon: IconName;
  maxBytes: number;
  maxFiles: number;
  /** Fewer images than this make nothing yet. */
  minFiles: number;
  zipName: string;
  options: (values: Record<string, OptionValue>) => readonly OptionField[];
  make: (
    images: readonly ListImage[],
    values: Record<string, OptionValue>,
    signal: AbortSignal,
  ) => Promise<Made>;
}

type Result = { key: string } & ({ made: Made } | { problem: string });

const messageOf = (error: unknown) =>
  error instanceof ImageProblem
    ? error.message
    : 'Your browser could not read this image. The file may be damaged.';

function defaultsOf(config: ImageListConfig) {
  const values: Record<string, OptionValue> = {};
  for (let i = 0; i < 2; i++) for (const o of config.options(values)) values[o.id] ??= o.default;
  return values;
}

function RowButton(props: { label: string; icon: IconName; isOff?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className={buttonClass('ghost', 'sm')}
      aria-label={props.label}
      aria-disabled={props.isOff ? 'true' : undefined}
      onClick={() => {
        if (!props.isOff) props.onClick();
      }}
    >
      <Icon name={props.icon} size={16} />
    </button>
  );
}

export function ImageListWorkspace({ config }: { config: ImageListConfig }) {
  const [images, setImages] = useState<ListImage[]>([]);
  const [values, setValues] = useState(() => {
    let all = defaultsOf(config);
    for (let i = 0; i < 2; i++)
      all = { ...all, ...recallOptions(config.toolId, config.options(all)) };
    return all;
  });
  const [result, setResult] = useState<Result | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [said, setSaid] = useState('');
  const nextId = useRef(1);
  const choose = useRef<HTMLButtonElement>(null);
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const isRoomy = useRoomy();
  const single = config.maxFiles === 1;

  const options = config.options(values);
  const enough = images.length >= config.minFiles;
  const key = JSON.stringify([images.map((i) => i.id), options.map((o) => values[o.id])]);
  const isCurrent = result?.key === key;
  const made = isCurrent && 'made' in result ? result.made : null;
  const status =
    images.length === 0
      ? problems.length > 0
        ? 'invalid'
        : 'empty'
      : !enough || (isCurrent && !made)
        ? 'invalid'
        : made
          ? 'success'
          : 'running';

  useProvidedFiles(() => images.map((i) => asFile(i.file, i.name)));

  const run = useEffectEvent(async (signal: AbortSignal) => {
    const all = { ...Object.fromEntries(options.map((o) => [o.id, o.default])), ...values };
    let next: Result;
    try {
      const done = await config.make(images, all, signal);
      next = { key, made: done };
    } catch (error) {
      next = { key, problem: messageOf(error) };
    }
    if (!signal.aborted) setResult(next);
  });
  useEffect(() => {
    if (!enough) return;
    const stop = new AbortController();
    const timer = window.setTimeout(() => void run(stop.signal), 200);
    return () => {
      stop.abort();
      window.clearTimeout(timer);
    };
  }, [key, enough]);

  async function add(files: readonly File[]) {
    setSaid('');
    const found: string[] = [];
    const room = single ? 1 : config.maxFiles - images.length;
    if (files.length > room)
      found.push(
        single
          ? 'One image at a time. The first one was opened.'
          : `Up to ${config.maxFiles} images fit in the list. The others were left out.`,
      );
    for (const file of files.slice(0, room)) {
      try {
        const read = await readImage(file, config.maxBytes);
        const image = await loadRasterImage(read.file);
        const item = {
          id: nextId.current++,
          name: file.name || 'pasted-image',
          file: read.file,
          image,
        };
        setImages((list) => (single ? [item] : [...list, item]));
      } catch (error) {
        found.push(`${file.name || 'Pasted image'}: ${messageOf(error)}`);
      }
    }
    setProblems(found);
  }
  function move(index: number, by: -1 | 1) {
    const [one, other] = [images[index], images[index + by]];
    if (!one || !other) return;
    const list = [...images];
    [list[index], list[index + by]] = [other, one];
    setImages(list);
    setSaid(`${one.name} is now number ${index + by + 1}`);
  }
  function remove(id: number) {
    setImages(images.filter((i) => i.id !== id));
    choose.current?.focus();
  }
  function clear() {
    setImages([]);
    setResult(null);
    setProblems([]);
    setSaid('');
    choose.current?.focus();
  }
  async function download() {
    const [only] = made?.files ?? [];
    if (!made || !only) return;
    if (made.files.length === 1) return saveBlob(only.file, only.name);
    const names = uniqueNames(made.files.map((f) => f.name));
    const entries = await Promise.all(
      made.files.map(async (f, i) => ({
        name: names[i] as string,
        bytes: new Uint8Array(await f.file.arrayBuffer()),
      })),
    );
    const parts = buildZip(entries, new Date()) as Uint8Array<ArrayBuffer>[];
    saveBlob(new Blob(parts, { type: 'application/zip' }), `${config.zipName}.zip`);
  }

  const change = (next: Record<string, OptionValue>) => {
    setValues(next);
    rememberOptions(config.toolId, config.options(next), next);
  };
  const optionProps = {
    options,
    values,
    onChange: (id: string, value: OptionValue) => change({ ...values, [id]: value }),
  };
  const chooseText = single
    ? images.length
      ? 'Choose another image'
      : 'Choose image'
    : images.length
      ? 'Add images'
      : 'Choose images';
  return (
    <section
      aria-label={`${config.toolName} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={status}
    >
      <div className="cdt-card" data-sided data-empty={images.length === 0 || undefined}>
        <div
          role="group"
          aria-label="Image actions"
          className="cdt-card-actions flex flex-wrap items-center gap-sm bg-surface-secondary p-sm"
        >
          <ChooseButton
            label={chooseText}
            isAgain={enough}
            multiple={!single}
            onFiles={(files) => void add(files)}
            buttonRef={choose}
          />
          <ToolbarButton
            variant={made ? 'primary' : 'secondary'}
            icon="download"
            disabled={!made}
            reason={enough ? 'it is being made' : 'not enough images yet'}
            onClick={() => void download()}
          >
            {made && made.files.length > 1 ? 'Download all (ZIP)' : 'Download'}
          </ToolbarButton>
          {images.length > 0 && (
            <OpenFilesIn
              toolName={config.toolName}
              files={(made?.files ?? []).map((f) => ({ blob: f.file, name: f.name }))}
              disabled={!made}
              reason={enough ? 'it is being made' : 'not enough images yet'}
            />
          )}
          {/* On a phone it makes room for Open in. */}
          {(isDesktop || images.length === 0) && (
            <ToolbarButton
              variant="neutral"
              iconOnPhone={images.length > 0}
              icon="image"
              onClick={() => {
                void Promise.all(
                  Array.from({ length: Math.max(1, config.minFiles) }, () => sampleImage()),
                ).then(add);
              }}
            >
              {images.length === 0 ? 'Try a sample' : 'Sample'}
            </ToolbarButton>
          )}
          <ToolbarButton
            variant="danger"
            iconOnPhone
            icon="delete"
            disabled={images.length === 0}
            reason="the list is empty"
            onClick={clear}
          >
            Clear
          </ToolbarButton>
        </div>
        <div className="cdt-card-side">
          {isDesktop ? (
            <div role="group" aria-label="Options">
              <div className="cdt-studio-head">
                <h2 className="flex-1 text-label-lg text-on-surface">Settings</h2>
                <ResetOptions
                  options={optionProps.options}
                  values={optionProps.values}
                  onReset={() => change(defaultsOf(config))}
                />
              </div>
              <OptionsList {...optionProps} compact={!isRoomy} />
            </div>
          ) : (
            <SettingsSheet {...optionProps} onReset={() => change(defaultsOf(config))} />
          )}
        </div>
        <div className="cdt-stack">
          {problems.length > 0 && (
            <Message tone="warning" role="alert" title={problems.join(' ')} />
          )}
          <Announcer message={said} />
          <StatusRegion>
            {status === 'running' && <Message tone="info" title="Working…" />}
          </StatusRegion>
          {isCurrent && 'problem' in result && (
            <Message tone="error" role="alert" title={result.problem} />
          )}
          <DropArea onFiles={(files) => void add(files)}>
            {images.length === 0 ? (
              <DropHint several={!single} />
            ) : (
              <>
                {/* Short chips in a row leave the height to the result (ADR-127). */}
                {!single && (
                  <div className="flex max-h-36 flex-wrap items-center gap-sm overflow-y-auto border-b border-border p-sm lg:max-h-28">
                    <ol aria-label="Images" className="contents">
                      {images.map((item, index) => (
                        <li
                          key={item.id}
                          className="flex max-w-full items-center gap-xs rounded-base border border-border-input bg-surface pl-sm"
                          data-image-row
                        >
                          <span className="font-mono text-mono-sm">{index + 1}.</span>
                          <span className="max-w-40 truncate text-body-sm" title={item.name}>
                            {item.name}
                          </span>
                          <RowButton
                            label={`Move ${item.name} earlier`}
                            icon="arrow_back"
                            isOff={index === 0}
                            onClick={() => move(index, -1)}
                          />
                          <RowButton
                            label={`Move ${item.name} later`}
                            icon="arrow_forward"
                            isOff={index === images.length - 1}
                            onClick={() => move(index, 1)}
                          />
                          <RowButton
                            label={`Remove ${item.name}`}
                            icon="close"
                            onClick={() => remove(item.id)}
                          />
                        </li>
                      ))}
                    </ol>
                    {/* On a phone nothing can be dropped, and Add images stays at the top. */}
                    {images.length < config.maxFiles && (
                      <button
                        type="button"
                        className="cdt-add-more max-sm:hidden"
                        onClick={() => choose.current?.click()}
                        data-add-more
                      >
                        <Icon name="upload" size={18} />
                        Add more
                      </button>
                    )}
                  </div>
                )}
                {!enough && (
                  <p className="p-md text-body-sm text-on-surface-secondary">
                    Add at least {config.minFiles} images.
                  </p>
                )}
                {made && (
                  <div className="flex flex-col gap-sm p-md">
                    {made.notes.map((note) => (
                      <p key={note} className="text-body-sm text-on-surface" data-made-note>
                        {note}
                        {made.files.length === 1 &&
                          ` ${formatFileSize(made.files[0]?.file.size ?? 0)}.`}
                      </p>
                    ))}
                    <div className="cdt-made flex justify-center rounded-sm border border-border-input bg-image-checker p-sm">
                      <BlobPreview file={made.preview} alt="Preview of the result" />
                    </div>
                  </div>
                )}
              </>
            )}
          </DropArea>
        </div>
        {images.length === 0 && <NoUpload />}
      </div>
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
