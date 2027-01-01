/** One card for the tools that turn text into something to look at (ADR-127). */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { buttonClass } from '../../components/ui/variants';

export function DocCard(props: {
  actions: ReactNode;
  /** Left out when the text box brings its own label. */
  leftTitle?: string;
  left: ReactNode;
  rightTitle: string;
  rightNote?: ReactNode;
  right: ReactNode;
  /** The line under both panes. */
  status?: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-md border border-border-strong bg-surface">
      <div className="flex flex-wrap items-center gap-sm border-b border-border bg-surface-secondary px-md py-sm">
        {props.actions}
      </div>
      <div className="flex flex-col lg:grid lg:grid-cols-[2fr_3fr]">
        <div className="cdt-pane flex min-w-0 flex-col gap-xs p-md">
          {props.leftTitle && (
            <p className="text-label-md text-on-surface-secondary" aria-hidden="true">
              {props.leftTitle}
            </p>
          )}
          {props.left}
        </div>
        <div className="cdt-pane flex min-w-0 flex-col gap-xs border-border p-md max-lg:border-t lg:border-l">
          <div className="flex flex-wrap items-center justify-between gap-sm text-label-md text-on-surface-secondary">
            <span>{props.rightTitle}</span>
            {props.rightNote}
          </div>
          {props.right}
        </div>
      </div>
      {props.status && (
        <p className="border-t border-border bg-surface-secondary px-md py-xs text-label-md text-on-surface">
          {props.status}
        </p>
      )}
    </div>
  );
}

/** The text box of the left pane; it fills the pane. */
export const paneTextClass =
  'min-h-48 w-full flex-1 resize-none rounded-base border border-border-input bg-surface px-md py-xs font-mono text-body-sm text-on-surface';

/** One page of a PDF, drawn as a picture. */
export function PdfPagePreview(props: { bytes: Uint8Array<ArrayBuffer> }) {
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [failed, setFailed] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stop = new AbortController();
    let close: (() => void) | undefined;
    void (async () => {
      try {
        const { closeView, drawPage, viewPdf } = await import('./pdfFiles');
        const view = await viewPdf({ bytes: props.bytes });
        close = () => closeView(view);
        const wanted = Math.min(page, view.numPages);
        const canvas = await drawPage(view, wanted, { side: 1100 }, stop.signal);
        if (stop.signal.aborted) return;
        canvas.setAttribute('aria-hidden', 'true');
        box.current?.replaceChildren(canvas);
        setPages(view.numPages);
        setFailed(false);
      } catch {
        if (!stop.signal.aborted) setFailed(true);
      }
    })();
    return () => {
      stop.abort();
      close?.();
    };
  }, [props.bytes, page]);

  const shown = Math.min(page, pages || page);
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-xs">
      {failed ? (
        <p className="text-body-sm text-on-surface-secondary">
          This page cannot be shown here. The file can still be downloaded.
        </p>
      ) : (
        <div
          ref={box}
          role="img"
          aria-label={`Page ${shown} of the PDF`}
          className="cdt-page flex min-h-0 flex-1 justify-center"
          data-page-preview
          data-pages={pages || undefined}
        />
      )}
      {pages > 1 && (
        <div className="flex items-center justify-center gap-sm text-label-md text-on-surface">
          <button
            type="button"
            className={buttonClass('secondary', 'sm')}
            disabled={shown === 1}
            onClick={() => setPage(shown - 1)}
          >
            Previous page
          </button>
          <span>
            {shown} of {pages}
          </span>
          <button
            type="button"
            className={buttonClass('secondary', 'sm')}
            disabled={shown === pages}
            onClick={() => setPage(shown + 1)}
          >
            Next page
          </button>
        </div>
      )}
    </div>
  );
}
