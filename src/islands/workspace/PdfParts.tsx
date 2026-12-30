/** Pieces that the PDF tools share: opening files, a password field and a page viewer (ADR-079). */
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { useEffect, useId, useRef, useState } from 'react';
import { buttonClass } from '../../components/ui/variants';
import { plural } from '../../engines/pdf-shared';
import { Icon } from './Icon';
import { Message } from './parts';
import { closeView, drawPage, PdfError, pdfMessage, viewPdf } from './pdfFiles';

export interface PdfSource {
  id: number;
  name: string;
  bytes: Uint8Array<ArrayBuffer>;
  password?: string;
  /** Set when the file could be opened. */
  view?: PDFDocumentProxy;
  problem?: string;
  /** The file is fine, but nobody has typed its password yet. */
  isLocked?: boolean;
}
export type OpenPdf = PdfSource & { view: PDFDocumentProxy };
export const isOpen = (source: PdfSource): source is OpenPdf => source.view !== undefined;

const THUMB_SIDE = 320;

let nextId = 1;
export async function readSource(file: File, maxBytes: number): Promise<PdfSource> {
  const source = { id: nextId++, name: file.name || 'pasted.pdf', bytes: new Uint8Array() };
  if (file.size > maxBytes)
    return { ...source, problem: `The file is larger than ${maxBytes / 1e6} MB.` };
  return openSource({ ...source, bytes: new Uint8Array(await file.arrayBuffer()) });
}
export async function openSource(source: PdfSource, password?: string): Promise<PdfSource> {
  const rest: PdfSource = { id: source.id, name: source.name, bytes: source.bytes };
  try {
    const view = await viewPdf({ bytes: source.bytes, password });
    return { ...rest, view, ...(password ? { password } : {}) };
  } catch (error) {
    const code = error instanceof PdfError ? error.code : 'PDF_DAMAGED';
    if (code === 'PDF_PASSWORD_NEEDED') return { ...rest, isLocked: true };
    return { ...rest, problem: pdfMessage(error), isLocked: code === 'PDF_PASSWORD_WRONG' };
  }
}

export const sourceFile = ({ bytes, name }: PdfSource): File =>
  new File([bytes], name, { type: 'application/pdf' });

/** Closes the documents of files that are gone, and all of them when the page goes. */
export function useClosing(sources: readonly PdfSource[]): void {
  const known = useRef<readonly PdfSource[]>([]);
  useEffect(() => {
    const kept = new Set(sources.map((s) => s.view));
    for (const { view } of known.current) if (!kept.has(view)) closeView(view);
    known.current = sources;
  }, [sources]);
  useEffect(
    () => () => {
      for (const { view } of known.current) closeView(view);
      known.current = [];
    },
    [],
  );
}

/** The empty state of the PDF tools. */
export const pdfHint = (several: boolean) => ({
  icon: 'picture_as_pdf' as const,
  title: several ? 'Drop PDF files here' : 'Drop a PDF here',
  text: 'The file is opened on your device.',
});

/** Why a PDF is not open: a problem, or a password that nobody has typed yet. */
export function ClosedPdf(props: {
  source: PdfSource;
  onPassword: (password: string) => Promise<void>;
}) {
  const { source } = props;
  return (
    <Message
      tone={source.problem ? 'error' : 'info'}
      role="alert"
      title={source.problem ? `${source.name}: ${source.problem}` : source.name}
    >
      {source.isLocked && (
        <div className="flex flex-col gap-xs">
          {!source.problem && <p>This PDF is locked. Type its password to open it.</p>}
          <PasswordForm source={source} onSubmit={props.onPassword} />
        </div>
      )}
    </Message>
  );
}

export function PasswordForm(props: {
  source: PdfSource;
  onSubmit: (password: string) => Promise<void>;
}) {
  const id = useId();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="flex flex-wrap items-center gap-sm"
      onSubmit={(e) => {
        e.preventDefault();
        if (busy || !password) return;
        setBusy(true);
        void props.onSubmit(password).finally(() => setBusy(false));
      }}
    >
      <label htmlFor={id} className="text-label-md text-on-surface">
        Password<span className="sr-only"> for {props.source.name}</span>
      </label>
      <input
        id={id}
        type="password"
        autoComplete="off"
        className="cdt-field w-48 max-w-full"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <button type="submit" className={buttonClass('secondary', 'sm')}>
        Open
      </button>
    </form>
  );
}

/** One page in the size of its box. A slower earlier page never replaces a later one. */
export function PageCanvas(props: {
  view: PDFDocumentProxy;
  page: number;
  side: number;
  /** Empty when the control around it has a name. */
  label: string;
  className?: string;
  /** Shows the page turned, clockwise. */
  rotate?: number;
}) {
  const { view, page, side, rotate = 0 } = props;
  const box = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const stop = new AbortController();
    drawPage(view, page, { side }, stop.signal).then(
      (drawn) => {
        const target = box.current;
        const context = target?.getContext('2d');
        if (stop.signal.aborted || !target || !context) return;
        const isSideways = rotate % 180 !== 0;
        target.width = isSideways ? drawn.height : drawn.width;
        target.height = isSideways ? drawn.width : drawn.height;
        context.translate(target.width / 2, target.height / 2);
        context.rotate((rotate * Math.PI) / 180);
        context.drawImage(drawn, -drawn.width / 2, -drawn.height / 2);
        drawn.width = drawn.height = 0;
        setFailed(false);
      },
      () => {
        if (!stop.signal.aborted) setFailed(true);
      },
    );
    return () => stop.abort();
  }, [view, page, side, rotate]);
  return failed ? (
    <p className="text-body-sm text-on-surface-secondary">This page could not be drawn.</p>
  ) : (
    <canvas
      ref={box}
      {...(props.label
        ? { role: 'img', 'aria-label': props.label }
        : { 'aria-hidden': 'true' as const })}
      width={Math.round(side * 0.7)}
      height={side}
      className={`max-h-full min-h-0 max-w-full border border-border-strong bg-white ${props.className ?? ''}`}
      data-page-canvas
    />
  );
}

/** Draws the page only when it comes into view, because a PDF can have hundreds. */
export function PageThumb(props: {
  view: PDFDocumentProxy;
  page: number;
  label: string;
  rotate?: number;
}) {
  const box = useRef<HTMLSpanElement>(null);
  const [isNear, setNear] = useState(false);
  useEffect(() => {
    if (isNear || !box.current) return;
    const watch = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setNear(true);
      },
      { rootMargin: '300px' },
    );
    watch.observe(box.current);
    return () => watch.disconnect();
  }, [isNear]);
  return (
    <span ref={box} className="flex h-40 w-full items-center justify-center">
      {isNear && <PageCanvas {...props} side={THUMB_SIDE} />}
    </span>
  );
}

export function PageButtons(props: {
  page: number;
  count: number;
  onChange: (page: number) => void;
}) {
  const { page, count, onChange } = props;
  const button = (label: string, icon: 'arrow_back' | 'arrow_forward', to: number) => {
    const off = to < 1 || to > count;
    return (
      <button
        type="button"
        className={buttonClass('ghost', 'sm')}
        aria-label={label}
        aria-disabled={off ? 'true' : undefined}
        onClick={() => {
          if (!off) onChange(to);
        }}
      >
        <Icon name={icon} size={16} />
      </button>
    );
  };
  return (
    <div role="group" aria-label="Page" className="flex items-center gap-xs">
      {button('Previous page', 'arrow_back', page - 1)}
      <span className="text-body-sm tabular-nums">
        Page {page} of {count}
      </span>
      {button('Next page', 'arrow_forward', page + 1)}
    </div>
  );
}

export const pageCount = (view: PDFDocumentProxy) => plural(view.numPages, 'page');
