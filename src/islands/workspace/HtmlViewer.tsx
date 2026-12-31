/**
 * Static HTML preview island (ADR-050). Its own two-panel layout, because the result is a rendered
 * document instead of text. The preview changes only when the user asks for it.
 */
import { useEffect, useRef, useState } from 'react';
import { badgeTones, buttonClass } from '../../components/ui/variants';
import { engine } from '../../engines/html-preview';
import htmlViewer from '../../registry/tools/html-viewer';
import { checkFileSize, decodeUtf8 } from '../../workspace/files';
import { formatBytes } from '../../workspace/format';
import { PROVISIONAL_LIMITS } from '../../workspace/limits';
import { utf8ByteLength } from '../../workspace/utf8';
import { readClipboard } from '../../workspace/deliver';
import { CodeEditor, type EditorHandle } from './CodeEditor';
import { HtmlPreviewFrame, type PreviewWidth } from './HtmlPreviewFrame';
import { useDarkMode } from './hooks';
import { Icon } from './Icon';
import { Message, StaleBadge, ToolbarButton, WorkspaceFooter } from './parts';

type Status = 'empty' | 'dirty' | 'success' | 'invalid' | 'failed';

const STATUS_TEXT: Record<Status, string> = {
  empty: 'Ready',
  dirty: 'Edited, preview not updated',
  success: 'Preview updated',
  invalid: 'No preview',
  failed: 'Failed',
};

export function HtmlViewer({ name, sample }: { name: string; sample: string }) {
  const { hardBytes } = htmlViewer.limits;
  const dark = useDarkMode();
  const editorRef = useRef<EditorHandle>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<Status>('empty');
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ id: number; document: string } | null>(null);
  const [inputBytes, setInputBytes] = useState(0);
  const [wrap, setWrap] = useState(true);
  const [width, setWidth] = useState<PreviewWidth>('full');
  const [large, setLarge] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (large) dialogRef.current?.showModal();
  }, [large]);

  function fail(message: string, next: Status = 'failed') {
    setError(message);
    setStatus(next);
  }

  function runPreview() {
    const result = engine(editorRef.current?.getText() ?? '', undefined, {
      progress: () => undefined,
    });
    if (!result.ok || result.output === undefined)
      return fail(result.diagnostics[0]?.message ?? 'The preview could not be made.', 'invalid');
    const { output } = result;
    setPreview((p) => ({ id: (p?.id ?? 0) + 1, document: output }));
    setError(null);
    setStatus('success');
  }

  function onEdit() {
    const text = editorRef.current?.getText() ?? '';
    setInputBytes(utf8ByteLength(text));
    setError(null);
    if (text === '') setPreview(null);
    setStatus(text === '' ? 'empty' : 'dirty');
  }

  async function handleFile(file: File | undefined) {
    if (!file) return;
    const problem = checkFileSize(file.size, hardBytes);
    if (problem) return fail(problem.message);
    const decoded = decodeUtf8(new Uint8Array(await file.arrayBuffer()));
    if (!decoded.ok) return fail(decoded.message);
    editorRef.current?.setText(decoded.text);
  }

  async function handlePaste() {
    try {
      editorRef.current?.setText(await readClipboard());
    } catch {
      setError('The browser did not allow reading the clipboard. Paste with the keyboard instead.');
    }
  }

  const stale = preview !== null && status !== 'success';

  const widthButtons = (['tablet', 'phone'] as const).map((w) => (
    <ToolbarButton
      key={w}
      icon="fullscreen_exit"
      pressed={width === w}
      hideOnPhone={w === 'phone'}
      onClick={() => setWidth((current) => (current === w ? 'full' : w))}
    >
      {w === 'tablet' ? 'Tablet width' : 'Phone width'}
    </ToolbarButton>
  ));
  const frame = preview && (
    <div
      className={`h-full ${width === 'tablet' ? 'overflow-x-auto' : ''}`}
      role="group"
      aria-label="Preview area"
      tabIndex={width === 'tablet' ? 0 : undefined} // the keyboard has to reach what scrolls
    >
      <HtmlPreviewFrame
        key={preview.id}
        document={preview.document}
        title="Preview of your HTML"
        width={width}
      />
    </div>
  );

  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={status}
      data-stale={stale ? 'true' : 'false'}
    >
      <div className="cdt-card">
        <div
          role="group"
          aria-label="Workspace actions"
          className="flex flex-wrap items-center gap-sm rounded-md border border-border bg-surface-secondary p-sm"
        >
          <button
            type="button"
            className={buttonClass('primary', 'md')}
            onClick={runPreview}
            data-action="process"
          >
            <Icon name="web" size={18} />
            Preview HTML
          </button>
          <p className="text-body-sm text-on-surface-secondary">
            Scripts, forms and remote images, styles and fonts are blocked.
          </p>
        </div>

        {error && <Message tone="error" role="alert" title={error} />}

        <div className="grid grid-cols-1 gap-md lg:grid-cols-2">
          <div
            className="flex min-w-0 flex-col rounded-md border border-border bg-editor"
            data-panel="input"
          >
            <div className="flex flex-wrap items-center gap-xs rounded-t-md border-b border-border bg-surface-secondary px-sm py-xs">
              <span className="mr-auto text-label-md text-on-surface">Input HTML</span>
              <input
                ref={fileRef}
                type="file"
                aria-label="Upload Input HTML file"
                accept=".html,.htm,.txt,text/html,text/plain"
                className="sr-only"
                tabIndex={-1}
                onChange={(e) => {
                  void handleFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <ToolbarButton icon="content_paste" onClick={() => void handlePaste()}>
                Paste
              </ToolbarButton>
              <ToolbarButton icon="upload" onClick={() => fileRef.current?.click()}>
                Upload
              </ToolbarButton>
              <ToolbarButton
                variant="neutral"
                icon="description"
                onClick={() => editorRef.current?.setText(sample)}
              >
                Sample
              </ToolbarButton>
              <ToolbarButton
                variant="danger"
                icon="delete"
                onClick={() => editorRef.current?.setText('')}
              >
                Clear
              </ToolbarButton>
              <ToolbarButton icon="wrap_text" pressed={wrap} onClick={() => setWrap((w) => !w)}>
                Wrap
              </ToolbarButton>
            </div>
            <div className="cdt-editor-h">
              <CodeEditor
                ref={editorRef}
                label="Input HTML"
                language="html"
                wrap={wrap}
                dark={dark}
                placeholder="Paste an HTML page or fragment…"
                highlightMaxChars={PROVISIONAL_LIMITS.highlightMaxChars}
                onChange={onEdit}
                onSubmit={runPreview}
              />
            </div>
          </div>

          <div
            className="flex min-w-0 flex-col rounded-md border border-border bg-surface-secondary"
            data-panel="output"
          >
            <div className="flex flex-wrap items-center gap-xs rounded-t-md border-b border-border px-md py-xs">
              <span className="mr-auto flex flex-wrap items-center gap-sm text-label-md text-on-surface">
                <span>
                  Preview<span className="max-sm:hidden"> of your HTML</span>
                </span>
                {stale && <StaleBadge />}
              </span>
              {widthButtons}
              <ToolbarButton
                icon="fullscreen"
                disabled={!preview}
                reason="Preview your HTML first."
                onClick={() => setLarge(true)}
              >
                Large view
              </ToolbarButton>
            </div>
            <div className="cdt-editor-h p-sm">
              {!large && frame}
              {!preview && (
                <p className="p-sm text-body-sm text-on-surface-muted">
                  Paste HTML or load Sample, then click Preview HTML.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-md rounded-md border border-border bg-surface-secondary px-md py-xs text-mono-sm text-on-surface-secondary">
          <span
            role="status"
            className={`rounded-sm border px-xs py-0.5 text-label-sm ${
              status === 'success' ? badgeTones.success : badgeTones.neutral
            }`}
          >
            {STATUS_TEXT[status]}
          </span>
          <span className="font-mono tabular-nums">Input: {formatBytes(inputBytes)}</span>
        </div>
      </div>

      {/* ADR-050 rule 5: our title bar, border and margin stay visible around the pasted page. */}
      <dialog
        ref={dialogRef}
        aria-label="Large preview of your HTML"
        onClose={() => setLarge(false)}
        className="m-auto h-[calc(100dvh-2rem)] max-h-none w-[calc(100vw-2rem)] max-w-none rounded-lg border-2 border-border-strong bg-surface-secondary p-0 text-on-surface backdrop:bg-black/50"
      >
        {large && (
          <div className="flex h-full flex-col">
            <div className="flex flex-wrap items-center gap-xs border-b border-border px-md py-xs">
              <span className="mr-auto flex flex-wrap items-center gap-sm text-label-md">
                Preview of your HTML
                {stale && <StaleBadge />}
              </span>
              {widthButtons}
              <ToolbarButton icon="close" onClick={() => dialogRef.current?.close()}>
                Close
              </ToolbarButton>
            </div>
            <div className="min-h-0 flex-1 p-sm">{frame}</div>
          </div>
        )}
      </dialog>

      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
