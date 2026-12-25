/** The pages of one or more PDFs as pictures: turn, move, copy and delete them (ADR-079). */
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { useEffect, useRef, useState } from 'react';
import { formatFileSize } from '../../engines/image-output';
import { moveItems, stepItems, turned } from '../../engines/pdf-organize';
import {
  baseName,
  describePages,
  MAX_PDF_BYTES,
  MAX_PDF_PAGES,
  parsePages,
  plural,
} from '../../engines/pdf-shared';
import { useProvidedFiles } from './hooks';
import { saveBlob } from './imageCanvas';
import { type Deliver, isDownload, OpenFilesIn } from './OpenFilesIn';
import { ChooseButton, DropArea } from './ImageInput';
import { Announcer, Message, StatusRegion, ToolbarButton, WorkspaceFooter } from './parts';
import { PDF_ACCEPT, pdfBlob, pdfMessage, runPdf, samplePdf } from './pdfFiles';
import {
  isOpen,
  openSource,
  PageThumb,
  PasswordForm,
  PdfHint,
  readSource,
  sourceFile,
  useClosing,
  type PdfSource,
} from './PdfParts';

interface Page {
  id: number;
  source: number;
  view: PDFDocumentProxy;
  /** In its own file, counted from 1. */
  number: number;
  rotation: number;
}

let nextPageId = 1;

export function PdfOrganizer({ name }: { name: string }) {
  const [sources, setSources] = useState<PdfSource[]>([]);
  const [pages, setPages] = useState<readonly Page[]>([]);
  const [chosen, setChosen] = useState<ReadonlySet<number>>(new Set());
  const [past, setPast] = useState<(readonly Page[])[]>([]);
  const [range, setRange] = useState('');
  const [problem, setProblem] = useState('');
  const [said, setSaid] = useState('');
  const [busy, setBusy] = useState(false);
  const [dropAt, setDropAt] = useState<number | null>(null);
  const anchor = useRef<number | null>(null);
  const choose = useRef<HTMLButtonElement>(null);
  const run = useRef<AbortController | null>(null);
  useClosing(sources);
  useProvidedFiles(() => sources.map(sourceFile));
  useEffect(() => () => run.current?.abort(), []);

  const selected = new Set(pages.filter((p) => chosen.has(p.id)));
  const none = selected.size === 0;
  const isMixed = new Set(pages.map((p) => p.source)).size > 1;

  function change(next: readonly Page[], message: string) {
    setPast((list) => [...list.slice(-49), pages]);
    setPages(next);
    setSaid(message);
  }
  function undo() {
    const last = past.at(-1);
    if (!last) return;
    setPages(last);
    setPast(past.slice(0, -1));
    setSaid('Last change undone');
  }
  function addPages(source: PdfSource) {
    const { view } = source;
    if (!view) return;
    const fresh = Array.from({ length: view.numPages }, (_, i) => ({
      id: nextPageId++,
      source: source.id,
      view,
      number: i + 1,
      rotation: 0,
    }));
    setPages((list) => {
      if (list.length + fresh.length <= MAX_PDF_PAGES) return [...list, ...fresh];
      setProblem(
        `${source.name} does not fit: one PDF can have up to ${plural(MAX_PDF_PAGES, 'page')} here.`,
      );
      return list;
    });
    setPast([]);
  }
  async function add(files: readonly File[], password?: string) {
    if (busy) return;
    setProblem('');
    setSaid('');
    for (const file of files) {
      let source = await readSource(file, MAX_PDF_BYTES);
      if (source.isLocked && password) source = await openSource(source, password);
      setSources((s) => [...s, source]);
      addPages(source);
    }
  }
  async function unlock(source: PdfSource, password: string) {
    const opened = await openSource(source, password);
    setSources((list) => list.map((s) => (s.id === source.id ? opened : s)));
    if (isOpen(opened)) {
      addPages(opened);
      choose.current?.focus();
    }
  }
  function clear() {
    setSources([]);
    setPages([]);
    setChosen(new Set());
    setPast([]);
    setRange('');
    setProblem('');
    setSaid('');
    choose.current?.focus();
  }
  function toggle(index: number, withRange: boolean) {
    const page = pages[index];
    if (!page) return;
    const next = new Set(chosen);
    if (withRange && anchor.current !== null) {
      const [from, to] = [Math.min(anchor.current, index), Math.max(anchor.current, index)];
      for (const p of pages.slice(from, to + 1)) next.add(p.id);
    } else if (!next.delete(page.id)) next.add(page.id);
    anchor.current = index;
    setChosen(next);
  }
  function selectRange(text: string) {
    setRange(text);
    const list = parsePages(text, pages.length);
    if (text.trim() && list.ok) setChosen(new Set(list.pages.map((n) => pages[n - 1]?.id ?? 0)));
    else if (!text.trim()) setChosen(new Set());
  }
  const list = parsePages(range, pages.length);

  function turn(by: number) {
    const next = pages.map((p) =>
      selected.has(p) ? { ...p, rotation: turned(p.rotation, by) } : p,
    );
    change(next, `Turned ${plural(selected.size, 'page')}`);
  }
  function step(by: -1 | 1) {
    change(stepItems(pages, selected, by), `Moved ${plural(selected.size, 'page')}`);
  }
  function drop(before: number) {
    setDropAt(null);
    if (none) return;
    change(moveItems(pages, selected, before), `Moved ${plural(selected.size, 'page')}`);
  }

  function copyPages() {
    change(
      pages.flatMap((p) => (selected.has(p) ? [p, { ...p, id: nextPageId++ }] : [p])),
      `Copied ${plural(selected.size, 'page')}`,
    );
  }
  function deletePages() {
    change(
      pages.filter((p) => !selected.has(p)),
      `Deleted ${plural(selected.size, 'page')}`,
    );
    setChosen(new Set());
    setRange('');
  }

  async function save(deliver: Deliver = saveBlob) {
    const used = sources.filter((s) => pages.some((p) => p.source === s.id));
    const stop = new AbortController();
    run.current = stop;
    setBusy(true);
    setProblem('');
    setSaid('');
    try {
      const { files, info } = await runPdf(
        {
          task: 'assemble',
          files: used.map(({ bytes, password }) => ({ bytes, password })),
          picks: pages.map((p) => ({
            source: used.findIndex((s) => s.id === p.source),
            page: p.number - 1,
            rotate: p.rotation,
          })),
        },
        stop.signal,
      );
      const blob = pdfBlob(files[0] as Uint8Array<ArrayBuffer>);
      deliver(blob, `${baseName(used[0]?.name ?? '')}-organized.pdf`);
      if (!isDownload(deliver)) return;
      setSaid(
        `Downloaded a PDF with ${plural(pages.length, 'page')}, ${formatFileSize(blob.size)}.${
          info.isSigned ? ' The digital signature of the old file is no longer valid in it.' : ''
        }`,
      );
    } catch (error) {
      if (!stop.signal.aborted) setProblem(pdfMessage(error));
    } finally {
      setBusy(false);
    }
  }

  const waiting = none ? 'choose a page first' : 'the PDF is being made';
  const act = (
    label: string,
    icon: Parameters<typeof ToolbarButton>[0]['icon'],
    onClick: () => void,
  ) => (
    <ToolbarButton
      iconOnPhone
      icon={icon}
      disabled={none || busy}
      reason={waiting}
      onClick={onClick}
    >
      {label}
    </ToolbarButton>
  );
  const closed = sources.filter((s) => !isOpen(s));
  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={
        busy ? 'running' : pages.length > 0 ? 'success' : sources.length > 0 ? 'invalid' : 'empty'
      }
    >
      <div className="cdt-card">
        <div
          role="group"
          aria-label="PDF actions"
          className="flex flex-wrap items-center gap-sm bg-surface-secondary p-sm"
        >
          <ChooseButton
            label={pages.length > 0 ? 'Add PDF' : 'Choose PDF'}
            accept={PDF_ACCEPT}
            multiple
            onFiles={(files) => void add(files)}
            buttonRef={choose}
          />
          <ToolbarButton
            variant="secondary"
            iconOnPhone
            icon="download"
            disabled={pages.length === 0 || busy}
            reason={busy ? 'the PDF is being made' : 'no page yet'}
            onClick={() => void save()}
          >
            Download PDF
          </ToolbarButton>
          {pages.length > 0 && (
            <OpenFilesIn
              toolName={name}
              make={(deliver) => void save(deliver)}
              disabled={busy}
              reason={'the PDF is being made'}
            />
          )}
          {sources.length === 0 ? (
            <ToolbarButton
              iconOnPhone
              icon="description"
              onClick={() => {
                choose.current?.focus();
                void samplePdf().then((file) => add([file]));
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
        {(pages.length > 0 || past.length > 0) && (
          <div
            role="group"
            aria-label="Chosen pages"
            className="flex flex-wrap items-center gap-x-sm gap-y-xs bg-surface-secondary px-sm py-xs"
          >
            <label className="inline-flex items-center gap-sm pl-xs text-label-md text-on-surface-secondary">
              Select
              <input
                type="text"
                className="cdt-field w-28 font-mono"
                placeholder="1-3, 5"
                aria-label="Select pages by number"
                aria-invalid={!list.ok || undefined}
                value={range}
                onChange={(e) => selectRange(e.target.value)}
              />
            </label>
            <ToolbarButton
              icon="check_circle"
              iconOnPhone
              onClick={() => {
                setRange('');
                setChosen(
                  selected.size === pages.length ? new Set() : new Set(pages.map((p) => p.id)),
                );
              }}
            >
              {selected.size === pages.length ? 'Select none' : 'Select all'}
            </ToolbarButton>
            <span className="mx-xs h-5 w-px bg-border-strong max-sm:hidden" />
            {act('Turn left', 'rotate_left', () => turn(-90))}
            {act('Turn right', 'rotate_right', () => turn(90))}
            {act('Earlier', 'arrow_back', () => step(-1))}
            {act('Later', 'arrow_forward', () => step(1))}
            {act('Duplicate', 'content_copy', copyPages)}
            {act('Delete', 'delete', deletePages)}
            <ToolbarButton
              iconOnPhone
              icon="undo"
              disabled={past.length === 0 || busy}
              reason="nothing changed yet"
              onClick={undo}
            >
              Undo
            </ToolbarButton>
          </div>
        )}
        <div className="cdt-stack">
          {problem && <Message tone="error" role="alert" title={problem} />}
          {!list.ok && range && <Message tone="warning" title={list.message} />}
          {closed.map((source) => (
            <Message
              key={source.id}
              tone={source.problem ? 'error' : 'info'}
              role="alert"
              title={source.problem ? `${source.name}: ${source.problem}` : source.name}
            >
              {source.isLocked && (
                <div className="flex flex-col gap-xs">
                  {!source.problem && <p>This PDF is locked. Type its password to open it.</p>}
                  <PasswordForm source={source} onSubmit={(p) => unlock(source, p)} />
                </div>
              )}
            </Message>
          ))}
          <Announcer message={said} />
          <StatusRegion>{busy && <Message tone="info" title="Making the PDF…" />}</StatusRegion>
          {!busy && said.startsWith('Downloaded') && <Message tone="success" title={said} />}
          <DropArea onFiles={(files) => void add(files)}>
            {pages.length === 0 && sources.length === 0 ? (
              <PdfHint several />
            ) : (
              <ol
                aria-label="Pages"
                className="grid grid-cols-2 gap-md p-md sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6"
              >
                {pages.map((page, index) => {
                  const isOn = chosen.has(page.id);
                  const file = sources.find((s) => s.id === page.source)?.name ?? '';
                  const origin = isMixed
                    ? ` (page ${page.number} of ${file})`
                    : page.number !== index + 1
                      ? ` (was ${page.number})`
                      : '';
                  return (
                    <li
                      key={page.id}
                      data-pdf-page
                      data-rotation={page.rotation}
                      className={`relative min-w-0 ${dropAt === index ? 'before:absolute before:inset-y-0 before:-left-2.5 before:w-1 before:rounded-full before:bg-primary' : ''}`}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', String(index + 1));
                        if (!isOn) setChosen(new Set([page.id]));
                      }}
                      onDragOver={(e) => {
                        if (e.dataTransfer.types.includes('Files')) return;
                        e.preventDefault();
                        const box = e.currentTarget.getBoundingClientRect();
                        setDropAt(index + (e.clientX > box.left + box.width / 2 ? 1 : 0));
                      }}
                      onDragEnd={() => setDropAt(null)}
                      onDrop={(e) => {
                        if (e.dataTransfer.types.includes('Files')) return;
                        e.preventDefault();
                        drop(dropAt ?? index);
                      }}
                    >
                      <button
                        type="button"
                        aria-pressed={isOn}
                        aria-label={`Page ${index + 1}${origin}`}
                        className={`flex w-full cursor-pointer flex-col items-center gap-xs rounded-base border-2 p-sm ${isOn ? 'border-primary bg-primary-container' : 'border-transparent bg-surface-secondary hover:border-border-strong'}`}
                        onClick={(e) => toggle(index, e.shiftKey)}
                      >
                        <PageThumb
                          view={page.view}
                          page={page.number}
                          rotate={page.rotation}
                          label=""
                        />
                        <span className="w-full truncate text-center text-body-sm text-on-surface">
                          {index + 1}
                          <span className="text-on-surface-secondary">{origin}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
          </DropArea>
        </div>
      </div>
      <p className="sr-only" data-selected>
        {none
          ? ''
          : `Chosen: page ${describePages(pages.flatMap((p, i) => (selected.has(p) ? [i + 1] : [])))}`}
      </p>
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
