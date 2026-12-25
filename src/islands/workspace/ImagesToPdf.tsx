import { useEffect, useRef, useState } from 'react';
import { buttonClass } from '../../components/ui/variants';
import { formatFileSize } from '../../engines/image-output';
import {
  buildPdf,
  layoutPage,
  MARGINS,
  ORIENTATIONS,
  PAGE_SIZES,
  type Margin,
  type Orientation,
  type PageLayout,
  type PageOptions,
  type PageSize,
  type PdfImage,
} from '../../engines/pdf-images';
import { plainJpeg } from '../../engines/pdf-images/jpeg';
import imagesToPdf from '../../registry/tools/images-to-pdf';
import { useMediaQuery, useProvidedFiles } from './hooks';
import { asFile, type Deliver, isDownload, OpenFilesIn } from './OpenFilesIn';
import { recallOptions, rememberOptions } from '../../workspace/remembered-options';
import { Icon } from './Icon';
import { ChooseButton, DropArea, DropHint } from './ImageInput';
import {
  drawImage,
  encodeCanvas,
  encodePdfRows,
  freeCanvas,
  ImageProblem,
  readImage,
  sampleImage,
  saveBlob,
  type ReadImage,
} from './imageCanvas';
import { loadRasterImage } from './ImagePreview';
import { OptionsPanel, SettingsSheet, type OptionField, type OptionValue } from './OptionsBar';
import { Announcer, Message, StatusRegion, ToolbarButton, WorkspaceFooter } from './parts';

const MAX_PAGES = 100;
const THUMBNAIL_SIDE = 320;
/** Longest side with "Smaller file": about 170 dpi on A4, enough to read and to print text. */
const SMALL_SIDE = 2000;

interface Page {
  id: number;
  name: string;
  read: ReadImage;
  /** After rotation. */
  width: number;
  height: number;
  thumbnail: HTMLCanvasElement;
}
type Values = Record<string, OptionValue>;

const choices = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));
const OPTIONS: readonly OptionField[] = [
  {
    type: 'select',
    id: 'page',
    label: 'Page size',
    default: 'a4',
    choices: choices(PAGE_SIZES),
  },
  {
    type: 'select',
    id: 'orientation',
    label: 'Orientation',
    hint: 'Automatic turns the page for wide images.',
    default: 'auto',
    choices: choices(ORIENTATIONS),
  },
  {
    type: 'select',
    id: 'margin',
    label: 'Margin',
    default: 'none',
    choices: Object.entries(MARGINS).map(([value, { label }]) => ({ value, label })),
  },
  {
    type: 'select',
    id: 'quality',
    label: 'Image quality',
    hint: 'Smaller file reduces large images to 2,000 pixels and compresses them.',
    default: 'original',
    choices: [
      { value: 'original', label: 'Full quality' },
      { value: 'small', label: 'Smaller file' },
    ],
  },
];
const defaults = (): Values => Object.fromEntries(OPTIONS.map((o) => [o.id, o.default]));

const pageOptions = (values: Values): PageOptions => ({
  page: values['page'] as PageSize,
  orientation: values['orientation'] as Orientation,
  margin: values['margin'] as Margin,
});

const messageOf = (error: unknown) =>
  error instanceof ImageProblem
    ? error.message
    : 'Your browser could not read this image. The file may be damaged.';

async function openPage(file: File, id: number): Promise<Page> {
  const read = await readImage(file, imagesToPdf.limits.hardBytes);
  const image = await loadRasterImage(read.file);
  const { naturalWidth: width, naturalHeight: height } = image;
  const scale = Math.min(1, THUMBNAIL_SIDE / Math.max(width, height));
  const thumbnail = drawImage(image, {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
    fill: '#ffffff',
  });
  return { id, name: file.name || 'pasted-image', read, width, height, thumbnail };
}

/** JPEG files go in as they are where possible. Other photos become JPEG, the rest stays exact. */
async function toPdfImage(page: Page, isSmall: boolean, signal: AbortSignal): Promise<PdfImage> {
  const { format } = page.read.info;
  const scale = isSmall ? Math.min(1, SMALL_SIDE / Math.max(page.width, page.height)) : 1;
  if (format === 'jpeg' && !isSmall) {
    const plain = plainJpeg(new Uint8Array(await page.read.file.arrayBuffer()));
    if (plain) return { ...plain, coding: 'jpeg' };
  }
  const image = await loadRasterImage(page.read.file);
  const canvas = drawImage(image, {
    width: Math.max(1, Math.round(page.width * scale)),
    height: Math.max(1, Math.round(page.height * scale)),
    fill: '#ffffff',
  });
  try {
    const isPhoto = format === 'jpeg' || format === 'webp' || format === 'avif';
    if (!isSmall && !isPhoto) return await encodePdfRows(canvas, signal);
    const jpeg = await encodeCanvas(canvas, 'jpeg', isSmall ? 0.75 : 0.95);
    const bytes = new Uint8Array(await jpeg.arrayBuffer());
    return { width: canvas.width, height: canvas.height, components: 3, coding: 'jpeg', bytes };
  } finally {
    freeCanvas(canvas);
  }
}

export function ImagesToPdf({ name }: { name: string }) {
  const [pages, setPages] = useState<Page[]>([]);
  const [values, setValues] = useState(() => recallOptions('images-to-pdf', OPTIONS));
  const [problems, setProblems] = useState<string[]>([]);
  const [progress, setProgress] = useState<number | null>(null);
  const [said, setSaid] = useState('');
  const nextId = useRef(1);
  const choose = useRef<HTMLButtonElement>(null);
  const run = useRef<AbortController | null>(null);
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  useEffect(() => () => run.current?.abort(), []);
  useProvidedFiles(() => pages.map((p) => asFile(p.read.file, p.name)));

  const busy = progress !== null;
  async function add(files: readonly File[]) {
    if (busy) return;
    setSaid('');
    const found: string[] = [];
    const room = MAX_PAGES - pages.length;
    if (files.length > room)
      found.push(`A PDF can have up to ${MAX_PAGES} images here. The others were left out.`);
    let added = 0;
    for (const file of files.slice(0, room)) {
      try {
        const page = await openPage(file, nextId.current++);
        added += 1;
        setPages((list) => [...list, page]);
      } catch (error) {
        found.push(`${file.name || 'Pasted image'}: ${messageOf(error)}`);
      }
    }
    setProblems(found);
    if (added) setSaid(`Added ${added} ${added === 1 ? 'page' : 'pages'}`);
  }
  function move(index: number, by: -1 | 1) {
    const page = pages[index];
    const other = pages[index + by];
    if (!page || !other) return;
    const list = [...pages];
    [list[index], list[index + by]] = [other, page];
    setPages(list);
    setSaid(`${page.name} is now page ${index + by + 1}`);
  }
  function clear() {
    setPages([]);
    setProblems([]);
    setSaid('');
    choose.current?.focus();
  }
  async function create(deliver: Deliver = saveBlob) {
    if (busy || pages.length === 0) return;
    const stop = new AbortController();
    run.current = stop;
    setProblems([]);
    setSaid('');
    let current: Page | undefined;
    try {
      const images: { image: PdfImage; layout: PageLayout }[] = [];
      for (const page of pages) {
        current = page;
        setProgress(images.length + 1);
        const image = await toPdfImage(page, values['quality'] === 'small', stop.signal);
        if (stop.signal.aborted) return;
        images.push({ image, layout: layoutPage(page.width, page.height, pageOptions(values)) });
      }
      const file = new Blob(buildPdf(images) as Uint8Array<ArrayBuffer>[], {
        type: 'application/pdf',
      });
      const base = pages.length === 1 ? pages[0]?.name.replace(/\.[^.]{1,5}$/, '') : '';
      deliver(file, `${base || 'images'}.pdf`);
      if (!isDownload(deliver)) return;
      setSaid(
        `Downloaded a PDF with ${images.length} ${images.length === 1 ? 'page' : 'pages'}, ${formatFileSize(file.size)}.`,
      );
    } catch (error) {
      if (!stop.signal.aborted) setProblems([`${current?.name ?? ''}: ${messageOf(error)}`]);
    } finally {
      setProgress(null);
    }
  }

  const change = (next: Values) => {
    setValues(next);
    rememberOptions('images-to-pdf', OPTIONS, next);
  };
  const optionProps = {
    options: OPTIONS,
    values,
    onChange: (id: string, value: OptionValue) => change({ ...values, [id]: value }),
    onReset: () => change(defaults()),
  };
  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={
        busy ? 'running' : pages.length > 0 ? 'success' : problems.length > 0 ? 'invalid' : 'empty'
      }
    >
      <div className="cdt-card">
        <div
          role="group"
          aria-label="PDF actions"
          className="flex flex-wrap items-center gap-sm bg-surface-secondary p-sm"
        >
          <ChooseButton
            label={pages.length > 0 ? 'Add images' : 'Choose images'}
            multiple
            onFiles={(files) => void add(files)}
            buttonRef={choose}
          />
          <ToolbarButton
            variant="secondary"
            iconOnPhone
            icon="download"
            disabled={pages.length === 0 || busy}
            reason={busy ? 'the PDF is being made' : 'no image yet'}
            onClick={() => void create()}
          >
            Download PDF
          </ToolbarButton>
          {pages.length > 0 && (
            <OpenFilesIn
              toolName={name}
              make={(deliver) => void create(deliver)}
              disabled={busy}
              reason={'the PDF is being made'}
            />
          )}
          {/* One of the two at a time, so that the buttons fit in one row on a phone. */}
          {pages.length === 0 && problems.length === 0 ? (
            <ToolbarButton
              iconOnPhone
              icon="image"
              onClick={() => {
                choose.current?.focus();
                void sampleImage().then((file) => add([file]));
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
        {!isDesktop && (
          <div className="bg-surface-secondary">
            <SettingsSheet {...optionProps} />
          </div>
        )}
        <div className="flex">
          <div className="cdt-stack">
            {problems.length > 0 && (
              <Message tone="error" role="alert" title="Some images could not be used">
                <ul className="list-disc pl-lg">
                  {problems.map((text) => (
                    <li key={text} className="wrap-anywhere">
                      {text}
                    </li>
                  ))}
                </ul>
              </Message>
            )}
            <Announcer message={said} />
            <StatusRegion>
              {busy && (
                <Message tone="info" title={`Adding page ${progress} of ${pages.length}…`} />
              )}
            </StatusRegion>
            {!busy && said.startsWith('Downloaded') && <Message tone="success" title={said} />}
            <DropArea onFiles={(files) => void add(files)}>
              {pages.length === 0 ? (
                <DropHint several />
              ) : (
                <ol
                  aria-label="Pages"
                  className="grid grid-cols-2 gap-md p-md sm:grid-cols-3 xl:grid-cols-4"
                >
                  {pages.map((page, index) => (
                    <PageCard
                      key={page.id}
                      page={page}
                      number={index + 1}
                      isLast={index === pages.length - 1}
                      layout={layoutPage(page.width, page.height, pageOptions(values))}
                      isLocked={busy}
                      onMove={(by) => move(index, by)}
                      onRemove={() => {
                        setPages(pages.filter((p) => p.id !== page.id));
                        setSaid(`Removed ${page.name}`);
                        choose.current?.focus();
                      }}
                    />
                  ))}
                </ol>
              )}
            </DropArea>
          </div>
          {isDesktop && <OptionsPanel {...optionProps} />}
        </div>
      </div>
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}

function PageCard(props: {
  page: Page;
  number: number;
  isLast: boolean;
  layout: PageLayout;
  isLocked: boolean;
  onMove: (by: -1 | 1) => void;
  onRemove: () => void;
}) {
  const { page, number, layout, isLocked } = props;
  const canvas = useRef<HTMLCanvasElement>(null);
  const { width, height, image } = layout;
  const scale = THUMBNAIL_SIDE / Math.max(width, height);
  const [w, h] = [Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale))];
  const box = [image.x, image.y, image.width, image.height].map((n) => n * scale).join(' ');
  useEffect(() => {
    const sheet = canvas.current;
    const context = sheet?.getContext('2d');
    if (!sheet || !context) return;
    sheet.width = w;
    sheet.height = h;
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, w, h);
    const [x = 0, y = 0, imageWidth = 0, imageHeight = 0] = box.split(' ').map(Number);
    context.drawImage(page.thumbnail, x, y, imageWidth, imageHeight);
  }, [page, w, h, box]);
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
      aria-disabled={off || isLocked ? 'true' : undefined}
      onClick={() => {
        if (!off && !isLocked) act();
      }}
    >
      <Icon name={icon} size={16} />
    </button>
  );
  return (
    <li className="flex min-w-0 flex-col gap-xs" data-pdf-page>
      <div className="flex h-44 items-center justify-center rounded-sm bg-surface-secondary p-sm">
        <canvas
          ref={canvas}
          role="img"
          aria-label={`Page ${number}: ${page.name}`}
          className="max-h-full max-w-full border border-border-strong"
        />
      </div>
      <p className="truncate text-body-sm text-on-surface" title={page.name}>
        <span className="font-mono text-mono-sm">{number}.</span> {page.name}
      </p>
      <div className="flex items-center justify-between">
        {tool(`Move ${page.name} earlier`, 'arrow_back', () => props.onMove(-1), number === 1)}
        {tool(`Move ${page.name} later`, 'arrow_forward', () => props.onMove(1), props.isLast)}
        {tool(`Remove ${page.name}`, 'close', props.onRemove)}
      </div>
    </li>
  );
}
