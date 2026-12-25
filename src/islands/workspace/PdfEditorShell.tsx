/** What the tools that work on the pages of one PDF have in common: open, turn pages, save. */
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { formatFileSize } from '../../engines/image-output';
import { MAX_PDF_BYTES } from '../../engines/pdf-shared';
import type { PdfTask } from '../../engines/pdf-tasks';
import { saveBlob } from './imageCanvas';
import { useProvidedFiles } from './hooks';
import { ChooseButton, DropArea } from './ImageInput';
import { type Deliver, isDownload, OpenFilesIn } from './OpenFilesIn';
import { Announcer, Message, StatusRegion, ToolbarButton, WorkspaceFooter } from './parts';
import { PDF_ACCEPT, pdfBlob, pdfMessage, runPdf, samplePdf, SIGNATURE_NOTE } from './pdfFiles';
import {
  openSource,
  PageButtons,
  PasswordForm,
  PdfHint,
  readSource,
  sourceFile,
  useClosing,
  type OpenPdf,
  type PdfSource,
} from './PdfParts';

export type Unfinished<T> = T extends { file: unknown } ? Omit<T, 'file'> : never;
export interface PageSize {
  width: number;
  height: number;
}

export function usePdfEditor(onOpen: () => void) {
  const [source, setSource] = useState<PdfSource | null>(null);
  const [page, setPage] = useState(1);
  /** In points, as the page is seen. */
  const [measured, setMeasured] = useState<(PageSize & { of: string }) | null>(null);
  const [problem, setProblem] = useState('');
  const [said, setSaid] = useState('');
  const [busy, setBusy] = useState('');
  const choose = useRef<HTMLButtonElement>(null);
  const run = useRef<AbortController | null>(null);
  useClosing(source ? [source] : []);
  useProvidedFiles(() => (source ? [sourceFile(source)] : []));
  useEffect(() => () => run.current?.abort(), []);
  const view = source?.view;
  const key = `${source?.id}/${page}`;
  // Boxes are drawn only with the size of the page that is shown.
  const size = measured?.of === key ? measured : null;
  useEffect(() => {
    let isOld = false;
    void view?.getPage(page).then((found) => {
      const { width, height } = found.getViewport({ scale: 1 });
      if (!isOld) setMeasured({ width, height, of: key });
    });
    return () => {
      isOld = true;
    };
  }, [view, page, key]);

  function show(next: PdfSource | null) {
    setSource(next);
    setPage(1);
    onOpen();
  }
  async function add(files: readonly File[]) {
    const [file] = files;
    if (!file || busy) return;
    setProblem(files.length > 1 ? 'One PDF at a time. Only the first file was opened.' : '');
    setSaid('');
    show(await readSource(file, MAX_PDF_BYTES));
  }
  /** Runs a job that can be stopped and shows what went wrong. */
  async function work(label: string, job: (signal: AbortSignal) => Promise<string>) {
    if (busy) return;
    const stop = new AbortController();
    run.current = stop;
    setBusy(label);
    setProblem('');
    setSaid('');
    try {
      setSaid(await job(stop.signal));
    } catch (error) {
      if (!stop.signal.aborted) setProblem(pdfMessage(error));
    } finally {
      setBusy('');
    }
  }
  async function save(
    makeTask: (open: OpenPdf, signal: AbortSignal) => Promise<Unfinished<PdfTask>>,
    name: string,
    deliver: Deliver = saveBlob,
  ) {
    if (!source?.view) return;
    const open = source as OpenPdf;
    await work('Making the PDF…', async (signal) => {
      const task = await makeTask(open, signal);
      const file = { bytes: open.bytes, password: open.password };
      const { files, info } = await runPdf({ ...task, file } as PdfTask, signal);
      const blob = pdfBlob(files[0] as Uint8Array<ArrayBuffer>);
      deliver(blob, name);
      if (!isDownload(deliver)) return '';
      return `Downloaded ${name}, ${formatFileSize(blob.size)}.${info.isSigned ? ` ${SIGNATURE_NOTE}` : ''}`;
    });
  }
  return {
    ...{ source, view, page, size, problem, said, busy, choose },
    ...{ setPage, setProblem, setSaid, show, add, work, save },
  };
}
export type PdfEditor = ReturnType<typeof usePdfEditor>;

export function PdfEditorShell(props: {
  name: string;
  editor: PdfEditor;
  /** Why the result cannot be saved yet. */
  waitsFor: string | null;
  onSave: (deliver?: Deliver) => void;
  /** Between the toolbar and the page. */
  controls: ReactNode;
  /** The page with its boxes. */
  children: (view: PDFDocumentProxy, size: PageSize) => ReactNode;
}) {
  const { editor, waitsFor } = props;
  const { source, view, size, page, busy, problem, said, choose } = editor;
  return (
    <section
      aria-label={`${props.name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={busy ? 'running' : view ? 'success' : problem || source ? 'invalid' : 'empty'}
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
            multiple={false}
            onFiles={(files) => void editor.add(files)}
            buttonRef={choose}
          />
          <ToolbarButton
            variant="secondary"
            iconOnPhone
            icon="download"
            disabled={!view || !!busy || waitsFor !== null}
            reason={busy ? 'still working' : (waitsFor ?? 'no file yet')}
            onClick={() => props.onSave()}
          >
            Download PDF
          </ToolbarButton>
          {view && (
            <OpenFilesIn
              toolName={props.name}
              make={props.onSave}
              disabled={!!busy || waitsFor !== null}
              reason={busy ? 'still working' : (waitsFor ?? 'no file yet')}
            />
          )}
          {source === null ? (
            <ToolbarButton
              iconOnPhone
              icon="description"
              onClick={() => {
                choose.current?.focus();
                void samplePdf().then((file) => editor.add([file]));
              }}
            >
              Sample
            </ToolbarButton>
          ) : (
            <ToolbarButton
              iconOnPhone
              icon="delete"
              disabled={!!busy}
              onClick={() => {
                editor.show(null);
                editor.setProblem('');
                editor.setSaid('');
                choose.current?.focus();
              }}
            >
              Clear
            </ToolbarButton>
          )}
        </div>
        <div className="cdt-stack">
          {problem && <Message tone="error" role="alert" title={problem} />}
          {source && !view && (
            <Message
              tone={source.problem ? 'error' : 'info'}
              role="alert"
              title={source.problem ? `${source.name}: ${source.problem}` : source.name}
            >
              {source.isLocked && (
                <div className="flex flex-col gap-xs">
                  {!source.problem && <p>This PDF is locked. Type its password to open it.</p>}
                  <PasswordForm
                    source={source}
                    onSubmit={async (password) => editor.show(await openSource(source, password))}
                  />
                </div>
              )}
            </Message>
          )}
          <Announcer message={said} />
          <StatusRegion>{busy && <Message tone="info" title={busy} />}</StatusRegion>
          {!busy && said && <Message tone="success" title={said} />}
          <DropArea onFiles={(files) => void editor.add(files)}>
            {!view ? (
              <PdfHint several={false} />
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-x-lg gap-y-sm border-b border-border px-md py-sm">
                  {props.controls}
                </div>
                <div className="flex flex-col gap-sm p-md">
                  <div className="flex flex-wrap items-center justify-between gap-sm">
                    <span className="text-label-lg wrap-anywhere text-on-surface">
                      {source?.name}
                    </span>
                    {view.numPages > 1 && (
                      <PageButtons page={page} count={view.numPages} onChange={editor.setPage} />
                    )}
                  </div>
                  <div className="rounded-base border border-border-strong bg-surface-secondary p-sm sm:p-md">
                    {size && props.children(view, size)}
                  </div>
                </div>
              </>
            )}
          </DropArea>
        </div>
      </div>
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
