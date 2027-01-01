/** What the tools that work on the pages of one PDF have in common: open, turn pages, save. */
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { formatFileSize } from '../../engines/image-output';
import { MAX_PDF_BYTES } from '../../engines/pdf-shared';
import type { PdfTask } from '../../engines/pdf-tasks';
import { saveBlob } from '../../workspace/deliver';
import { FileStudio } from './FileStudio';
import { useProvidedFiles } from './hooks';
import { type Deliver, isDownload, OpenFilesIn } from './OpenFilesIn';
import { Announcer, Message, ToolbarButton } from './parts';
import { PDF_ACCEPT, pdfBlob, pdfMessage, runPdf, samplePdf, SIGNATURE_NOTE } from './pdfFiles';
import {
  ClosedPdf,
  openSource,
  PageButtons,
  pageCount,
  pdfHint,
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
  /** Beside the page. They are there before a PDF is. */
  controls: ReactNode;
  /** Above the page, for what needs its width. */
  above?: ReactNode;
  /** The page with its boxes. */
  children: (view: PDFDocumentProxy, size: PageSize) => ReactNode;
}) {
  const { editor, waitsFor } = props;
  const { source, view, size, page, busy, problem, said, choose } = editor;
  const reason = busy ? 'still working' : (waitsFor ?? 'no file yet');
  return (
    <FileStudio
      name={props.name}
      status={busy ? 'running' : view ? 'success' : problem || source ? 'invalid' : 'empty'}
      isEmpty={source === null}
      actionsLabel="PDF actions"
      hint={pdfHint(false)}
      choose={{
        label: 'Choose PDF',
        again: 'Choose another PDF',
        accept: PDF_ACCEPT,
        onFiles: (files) => void editor.add(files),
        buttonRef: choose,
      }}
      onSample={() => void samplePdf().then((file) => editor.add([file]))}
      onClear={() => {
        editor.show(null);
        editor.setProblem('');
        editor.setSaid('');
      }}
      isBusy={!!busy}
      progress={busy}
      headline={source?.name}
      detail={view && (said || pageCount(view))}
      main={
        <ToolbarButton
          variant="secondary"
          icon="download"
          disabled={!view || !!busy || waitsFor !== null}
          reason={reason}
          onClick={() => props.onSave()}
        >
          Download PDF
        </ToolbarButton>
      }
      openIn={
        view && (
          <OpenFilesIn
            isWide
            toolName={props.name}
            make={props.onSave}
            disabled={!!busy || waitsFor !== null}
            reason={reason}
          />
        )
      }
      messages={
        <>
          {problem && <Message tone="error" role="alert" title={problem} />}
          {source && !view && (
            <ClosedPdf
              source={source}
              onPassword={async (password) => editor.show(await openSource(source, password))}
            />
          )}
          <Announcer message={said} />
        </>
      }
      controls={props.controls}
    >
      {view && (
        <>
          {props.above && <div className="border-b border-border p-md">{props.above}</div>}
          <div className="flex flex-col gap-sm p-md">
            {view.numPages > 1 && (
              <PageButtons page={page} count={view.numPages} onChange={editor.setPage} />
            )}
            <div className="rounded-lg bg-surface-secondary p-sm sm:p-md">
              {size && props.children(view, size)}
            </div>
          </div>
        </>
      )}
    </FileStudio>
  );
}
