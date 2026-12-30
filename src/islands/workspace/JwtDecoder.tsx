import { useEffect, useMemo, useRef, useState } from 'react';
import jwtTool from '../../registry/tools/jwt-decoder';
import { readAuto } from '../../workspace/auto-preference';
import { engine, type DecodedJwtData } from '../../engines/jwt-decode';
import type { Diagnostic, Engine } from '../../workspace/contracts';
import type { Handover } from '../../workspace/handover';
import { checkFileSize, decodeUtf8 } from '../../workspace/files';
import { formatBytes, formatDuration } from '../../workspace/format';
import { PROVISIONAL_LIMITS, type WorkspaceLimits } from '../../workspace/limits';
import { createRunner, fromWebWorker } from '../../workspace/runner';
import { utf8ByteLength } from '../../workspace/utf8';
import { badgeTones, buttonClass } from '../../components/ui/variants';
import { CodeEditor, type EditorHandle } from './CodeEditor';
import { useDarkMode, useHandover, useMediaQuery } from './hooks';
import { Icon } from './Icon';
import {
  Disclosure,
  focusMainAction,
  Message,
  PanelTabs,
  SelectionNote,
  SplitSeparator,
  StaleBadge,
  StatusRegion,
  ToolbarButton,
  WorkspaceFooter,
  type PanelId,
} from './parts';

const AUTO_KEY = 'cdt:ws:jwt-decoder';

function isDecodedJwtData(v: unknown): v is DecodedJwtData {
  if (typeof v !== 'object' || v === null) return false;
  const kind = (v as { kind?: unknown }).kind;
  return kind === 'jws' || kind === 'jwe';
}

function JwtWorkspaceInner({
  name,
  sample,
  onReset,
}: {
  name: string;
  sample: string;
  onReset: () => void;
}) {
  const limits: WorkspaceLimits = useMemo(() => ({ ...PROVISIONAL_LIMITS, ...jwtTool.limits }), []);
  const editorRef = useRef<EditorHandle>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const runSeqRef = useRef(0);

  const dark = useDarkMode();
  const isDesktop = useMediaQuery('(min-width: 1024px)');

  const [auto, setAuto] = useState(() => readAuto(AUTO_KEY));
  const [inputRev, setInputRev] = useState(0);
  const [outputRev, setOutputRev] = useState<number | null>(null);
  const [isEmpty, setIsEmpty] = useState(true);
  const [status, setStatus] = useState<
    'empty' | 'dirty' | 'processing' | 'success' | 'invalid' | 'cancelled' | 'failed'
  >('empty');
  const [output, setOutput] = useState<string | null>(null);
  const [decoded, setDecoded] = useState<DecodedJwtData | null>(null);
  const [diagnostics, setDiagnostics] = useState<Diagnostic[]>([]);
  const [failureMsg, setFailureMsg] = useState<string | null>(null);
  const [stats, setStats] = useState<{ inputBytes: number; durationMs: number } | null>(null);

  const [wrapInput, setWrapInput] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [split, setSplit] = useState(50);
  const [tab, setTab] = useState<PanelId>('input');
  const [history, setHistory] = useState({ canUndo: false, canRedo: false });
  const [cursor, setCursor] = useState({ line: 1, column: 1 });
  const [notice, setNotice] = useState<{ tone: 'success' | 'error' | 'info'; text: string } | null>(
    null,
  );
  const [dragOver, setDragOver] = useState(false);
  const [selection, setSelection] = useState<Handover['selection']>();

  const runner = useMemo(
    () =>
      createRunner({
        workerThresholdBytes: limits.workerThresholdBytes,
        timeoutMs: limits.timeoutMs,
        inline: engine as Engine<unknown>,
        createWorker: () =>
          fromWebWorker(
            new Worker(new URL('../../engines/jwt-decode/worker.ts', import.meta.url), {
              type: 'module',
            }),
          ),
      }),
    [limits.workerThresholdBytes, limits.timeoutMs],
  );

  useEffect(() => () => runner.dispose(), [runner]);

  useEffect(() => {
    gridRef.current?.style.setProperty('--cdt-split', `${split}%`);
  }, [split]);

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(null), 6000);
    return () => window.clearTimeout(id);
  }, [notice]);

  const stale = output !== null && outputRev !== inputRev;
  const exportable = status === 'success' && output !== null && !stale;
  const processing = status === 'processing';
  const firstError = diagnostics.find((d) => d.severity === 'error');
  // The signature note is always shown above, and the expiry stands beside the claims.
  const notes = diagnostics.filter(
    (d) =>
      d.severity === 'warning' &&
      d.code !== 'JWT_SIGNATURE_NOT_VERIFIED' &&
      d.code !== 'JWT_EXPIRED',
  );
  const exportReason = stale ? 'output is out of date' : 'nothing to export yet';

  const notify = (tone: 'success' | 'error' | 'info', text: string) => setNotice({ tone, text });

  function runDecode(explicit = false, revOverride?: number) {
    window.clearTimeout(timerRef.current);
    const text = editorRef.current?.getText() ?? '';
    const trimmed = text.trim();
    if (trimmed.length === 0) {
      setStatus('empty');
      setIsEmpty(true);
      setOutput(null);
      setDecoded(null);
      setOutputRev(null);
      setDiagnostics([]);
      setFailureMsg(null);
      setStats(null);
      return;
    }

    const inputBytes = utf8ByteLength(text);
    if (inputBytes > limits.hardBytes) {
      setStatus('failed');
      setDiagnostics([]);
      setFailureMsg(
        `The token is ${formatBytes(inputBytes)}. This tool takes up to ${formatBytes(limits.hardBytes)}.`,
      );
      return;
    }

    const mySeq = ++runSeqRef.current;
    const myRev = revOverride ?? inputRev;
    setStatus('processing');
    setDiagnostics([]);
    setFailureMsg(null);

    const { promise } = runner.run(
      text,
      { nowSeconds: Math.floor(Date.now() / 1000) },
      { inputBytes },
    );
    void promise.then((outcome) => {
      if (mySeq !== runSeqRef.current) return;
      if (outcome.kind === 'cancelled') {
        setStatus('cancelled');
      } else if (outcome.kind === 'failed') {
        setStatus('failed');
        setFailureMsg(outcome.message);
      } else {
        const { result, durationMs } = outcome;
        if (result.ok) {
          setStatus('success');
          setOutput(result.output ?? '');
          setDecoded(isDecodedJwtData(result.data) ? result.data : null);
          setOutputRev(myRev);
          setDiagnostics(result.diagnostics);
          setStats({ inputBytes, durationMs });
          if (explicit && !isDesktop) setTab('output');
        } else {
          setStatus('invalid');
          setOutput(null);
          setDecoded(null);
          setOutputRev(null);
          setDiagnostics(result.diagnostics);
          setStats({ inputBytes, durationMs });
        }
      }
    });
  }

  function onEdit(info: { length: number }) {
    window.clearTimeout(timerRef.current);
    if (processing) {
      runSeqRef.current++;
      runner.cancel();
    }
    const nextRev = inputRev + 1;
    setInputRev(nextRev);
    if (info.length === 0) {
      setIsEmpty(true);
      setStatus('empty');
      setOutput(null);
      setDecoded(null);
      setOutputRev(null);
      setDiagnostics([]);
      setFailureMsg(null);
      setStats(null);
      return;
    }
    setIsEmpty(false);
    setStatus('dirty');
    setDiagnostics([]);
    setFailureMsg(null);
    if (auto && info.length <= limits.softBytes) {
      timerRef.current = window.setTimeout(() => runDecode(false, nextRev), limits.debounceMs);
    }
  }

  function cancelRun() {
    if (!processing) return;
    runSeqRef.current++;
    runner.cancel();
    setStatus('cancelled');
  }

  function jump(d: Diagnostic) {
    setTab('input');
    window.requestAnimationFrame(() => editorRef.current?.jumpTo(d.offset));
  }

  function loadText(text: string, sourceName?: string, skipSizeCheck = false) {
    if (!skipSizeCheck && utf8ByteLength(text) > limits.hardBytes) {
      notify(
        'error',
        `That token was not loaded. This tool takes up to ${formatBytes(limits.hardBytes)}.`,
      );
      return;
    }
    editorRef.current?.setText(text);
    setTab('input');
    if (sourceName) notify('info', `Loaded ${sourceName}.`);
  }

  useHandover({
    getTexts: () => [editorRef.current?.getText() ?? ''],
    receive: ({ texts, selection: origin }) => {
      setSelection(origin);
      if (texts[0]) loadText(texts[0]);
    },
    run: ({ selection: origin }) => {
      runDecode(true);
      if (origin === 'unread') editorRef.current?.focus();
      else focusMainAction();
    },
  });

  async function readFile(file: File) {
    const tooLarge = checkFileSize(file.size, limits.hardBytes);
    if (tooLarge) return notify('error', tooLarge.message);
    try {
      const res = decodeUtf8(new Uint8Array(await file.arrayBuffer()));
      if (!res.ok) return notify('error', res.message);
      loadText(res.text, file.name, true);
    } catch {
      notify('error', 'The file could not be read.');
    }
  }

  async function paste() {
    try {
      const text = await navigator.clipboard.readText();
      if (!text) return notify('info', 'The clipboard is empty.');
      loadText(text);
    } catch {
      notify(
        'error',
        'The browser blocked clipboard access. Click in the editor and press Ctrl/⌘+V instead.',
      );
    }
  }

  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      notify('success', `Copied ${label} to the clipboard.`);
    } catch {
      notify('error', 'Copying was blocked by the browser.');
    }
  }

  function download() {
    if (!exportable || output === null) return;
    const url = URL.createObjectURL(new Blob([output], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'decoded-jwt.txt';
    document.body.append(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('success', `Downloaded ${a.download}.`);
  }

  const badge = (() => {
    if (status === 'empty')
      return { tone: 'neutral' as const, icon: 'info' as const, text: 'Ready' };
    if (status === 'dirty')
      return {
        tone: 'neutral' as const,
        icon: 'info' as const,
        text: auto ? 'Updating…' : 'Edited, not decoded yet',
      };
    if (status === 'processing')
      return { tone: 'info' as const, icon: 'info' as const, text: 'Decoding…' };
    if (status === 'cancelled')
      return { tone: 'warning' as const, icon: 'warning' as const, text: 'Cancelled' };
    if (status === 'failed')
      return { tone: 'error' as const, icon: 'error' as const, text: 'Failed' };
    if (status === 'invalid')
      return { tone: 'error' as const, icon: 'error' as const, text: 'Invalid JWT' };
    if (decoded?.kind === 'jwe')
      return {
        tone: 'warning' as const,
        icon: 'warning' as const,
        text: 'Encrypted token',
      };
    if (decoded?.kind === 'jws' && decoded.isAlgNone)
      return { tone: 'warning' as const, icon: 'warning' as const, text: 'Decoded (alg: none)' };
    return {
      tone: 'success' as const,
      icon: 'check_circle' as const,
      text: 'Decoded, signature not checked',
    };
  })();

  const editorHeight = expanded ? 'h-[min(85dvh,1000px)]' : 'h-[min(56dvh,500px)]';
  const hideInactive = (id: PanelId) => (tab === id ? '' : 'max-lg:hidden');
  const panelBase = '@container flex min-w-0 flex-col rounded-md border border-border bg-editor';
  const toolbar =
    'flex flex-wrap items-center gap-xs rounded-t-md border-b border-border bg-surface-secondary px-sm py-xs';
  const panelRole = isDesktop ? { role: 'group' as const } : { role: 'tabpanel' as const };

  return (
    <section
      aria-labelledby="ws-heading"
      className="flex flex-col gap-md"
      data-workspace
      data-status={status}
      data-stale={stale ? 'true' : 'false'}
    >
      <h2 id="ws-heading" className="sr-only">
        {name} workspace
      </h2>

      <Message tone="warning" title="The signature is not checked">
        Anyone can write a token with any content. Your server has to check the signature with the
        key before it trusts what is written here.
      </Message>

      <div className="cdt-card">
        <div
          role="group"
          aria-label="Processing"
          className="flex flex-wrap items-center gap-sm rounded-md border border-border bg-surface-secondary p-sm"
        >
          <button
            type="button"
            className={buttonClass('primary', 'md')}
            aria-keyshortcuts="Control+Enter Meta+Enter"
            aria-disabled={isEmpty || processing ? 'true' : undefined}
            onClick={() => {
              if (!isEmpty && !processing) runDecode(true);
            }}
            data-action="process"
          >
            <Icon name="key" size={18} />
            {processing ? 'Decoding…' : 'Decode JWT'}
          </button>
          {!isDesktop && (
            <>
              <ToolbarButton
                icon="content_copy"
                onClick={() => output !== null && void copyText(output, 'decoded report')}
                disabled={!exportable}
                reason={exportReason}
              >
                Copy
              </ToolbarButton>
              <ToolbarButton
                icon="download"
                onClick={download}
                disabled={!exportable}
                reason={exportReason}
              >
                Download
              </ToolbarButton>
            </>
          )}
          {processing && (
            <button
              type="button"
              className={buttonClass('secondary', 'md')}
              onClick={() => {
                cancelRun();
                focusMainAction();
              }}
              data-action="cancel"
            >
              <Icon name="close" size={18} />
              Cancel
            </button>
          )}
          <label className="inline-flex min-h-control cursor-pointer items-center gap-sm rounded-base border border-border-input bg-surface px-md text-label-md text-on-surface select-none">
            <input
              type="checkbox"
              className="cdt-switch"
              checked={auto}
              onChange={(e) => {
                const checked = e.target.checked;
                setAuto(checked);
                try {
                  localStorage.setItem(AUTO_KEY, String(checked));
                } catch {
                  /* Current session still reflects the checkbox selection. */
                }
                if (checked && status === 'dirty') runDecode(false);
              }}
            />
            <span>Update as you type</span>
          </label>
        </div>

        {status === 'invalid' && firstError && (
          <Message
            tone="error"
            role="alert"
            title={`Error at line ${firstError.line}, column ${firstError.column}`}
            actions={
              <button
                type="button"
                className={buttonClass('secondary', 'sm')}
                onClick={() => jump(firstError)}
              >
                Jump to line {firstError.line}, col {firstError.column}
              </button>
            }
          >
            {firstError.message}
          </Message>
        )}

        {status === 'failed' && failureMsg && (
          <Message tone="error" role="alert" title="Processing failed">
            {failureMsg}
          </Message>
        )}

        <StatusRegion>
          {status === 'success' && notes.length > 0 && (
            <Message
              tone="warning"
              title={decoded?.kind === 'jwe' ? 'Encrypted token' : 'About this token'}
            >
              <ul className="list-disc pl-lg">
                {notes.map((w, i) => (
                  <li key={`${w.code}-${i}`}>{w.message}</li>
                ))}
              </ul>
            </Message>
          )}
        </StatusRegion>

        <div
          role="status"
          data-notice={notice?.tone}
          className={notice ? 'px-md py-sm text-label-md text-on-surface-secondary' : 'sr-only'}
        >
          {notice?.text}
        </div>
        <SelectionNote
          className="min-h-control px-md py-xs"
          selection={selection}
          isEmpty={isEmpty}
          onClear={() => {
            editorRef.current?.setText('');
            editorRef.current?.focus();
          }}
        />

        <PanelTabs
          active={tab}
          onChange={setTab}
          inputLabel="Encoded JWT"
          outputLabel="Decoded token"
        />

        <div
          ref={gridRef}
          className="grid grid-cols-1 gap-md lg:grid-cols-[var(--cdt-split,50%)_8px_minmax(0,1fr)] lg:gap-0"
          data-panels
        >
          <div
            {...panelRole}
            {...(isDesktop
              ? { 'aria-label': 'Encoded JWT' }
              : { id: 'ws-panel-input', 'aria-labelledby': 'ws-tab-input' })}
            className={`${panelBase} ${hideInactive('input')} ${dragOver ? 'outline-2 outline-primary' : ''}`}
            onDragOver={(e) => {
              if (e.dataTransfer.types.includes('Files')) {
                e.preventDefault();
                setDragOver(true);
              }
            }}
            onDragLeave={() => setDragOver(false)}
            onDropCapture={(e) => {
              const file = e.dataTransfer.files[0];
              if (!file) return;
              e.preventDefault();
              e.stopPropagation();
              setDragOver(false);
              void readFile(file);
            }}
            data-panel="input"
          >
            <div className={toolbar}>
              <span className="min-w-0 flex-1 basis-14 truncate text-label-md text-on-surface max-lg:hidden">
                Encoded JWT
              </span>
              <ToolbarButton icon="content_paste" onClick={() => void paste()}>
                Paste
              </ToolbarButton>
              <ToolbarButton icon="upload" onClick={() => fileRef.current?.click()}>
                Upload
              </ToolbarButton>
              <ToolbarButton variant="neutral" icon="description" onClick={() => loadText(sample)}>
                Sample
              </ToolbarButton>
              <ToolbarButton
                variant="danger"
                compact
                icon="delete"
                onClick={() => {
                  editorRef.current?.setText('');
                  editorRef.current?.focus();
                }}
                disabled={isEmpty}
                reason="the input is already empty"
              >
                Clear
              </ToolbarButton>
              <Disclosure
                variant="ghost"
                panelClassName="left-0 flex items-center gap-xs p-xs lg:right-0 lg:left-auto"
                label={
                  <>
                    <Icon name="history" size={16} />
                    <span className="lg:@max-[44rem]:sr-only">History</span>
                  </>
                }
              >
                <ToolbarButton
                  icon="undo"
                  onClick={() => editorRef.current?.undo()}
                  disabled={!history.canUndo}
                  reason="nothing to undo"
                >
                  Undo
                </ToolbarButton>
                <ToolbarButton
                  icon="redo"
                  onClick={() => editorRef.current?.redo()}
                  disabled={!history.canRedo}
                  reason="nothing to redo"
                >
                  Redo
                </ToolbarButton>
                <ToolbarButton
                  icon="delete"
                  onClick={() => {
                    onReset();
                    focusMainAction();
                  }}
                >
                  Clear all and history
                </ToolbarButton>
              </Disclosure>
              <ToolbarButton
                compact
                icon="wrap_text"
                pressed={wrapInput}
                onClick={() => setWrapInput((w) => !w)}
              >
                Wrap
              </ToolbarButton>
              <input
                ref={fileRef}
                type="file"
                accept=".txt,.jwt,text/plain"
                className="sr-only"
                tabIndex={-1}
                aria-label="Upload a file into Encoded JWT"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) void readFile(file);
                }}
              />
            </div>
            <div className={`relative overflow-hidden rounded-b-md ${editorHeight}`}>
              <CodeEditor
                ref={editorRef}
                errorOffset={firstError?.offset}
                label="Encoded JWT"
                language="plain"
                wrap={wrapInput}
                dark={dark}
                placeholder="Paste a token such as eyJhbGciOi…"
                highlightMaxChars={limits.highlightMaxChars}
                onChange={onEdit}
                onCursor={setCursor}
                onHistory={setHistory}
                onSubmit={() => runDecode(true)}
              />
            </div>
          </div>

          <SplitSeparator value={split} onChange={setSplit} containerRef={gridRef} />

          <div
            {...panelRole}
            {...(isDesktop
              ? { 'aria-label': 'Decoded token' }
              : { id: 'ws-panel-output', 'aria-labelledby': 'ws-tab-output' })}
            className={`${panelBase} ${hideInactive('output')}`}
            data-panel="output"
          >
            <div className={toolbar}>
              <div className="flex flex-1 items-center gap-sm">
                <span className="w-16 max-w-max grow truncate text-label-md text-on-surface max-lg:hidden">
                  Decoded token
                </span>
                <span className="shrink-0 rounded-sm border border-border bg-surface px-xs text-label-sm text-on-surface-muted">
                  Read-only
                </span>
                {stale && <StaleBadge />}
              </div>
              {isDesktop && (
                <>
                  <ToolbarButton
                    icon="content_copy"
                    onClick={() => output !== null && void copyText(output, 'decoded report')}
                    disabled={!exportable}
                    reason={exportReason}
                  >
                    Copy
                  </ToolbarButton>
                  <ToolbarButton
                    icon="download"
                    onClick={download}
                    disabled={!exportable}
                    reason={exportReason}
                  >
                    Download
                  </ToolbarButton>
                </>
              )}
              <ToolbarButton
                compact
                icon={expanded ? 'fullscreen_exit' : 'fullscreen'}
                pressed={expanded}
                onClick={() => setExpanded((x) => !x)}
              >
                {expanded ? 'Shrink' : 'Enlarge'}
              </ToolbarButton>
            </div>
            <div
              className={`relative overflow-y-auto rounded-b-md p-md ${editorHeight} ${stale ? 'grayscale' : ''}`}
              data-output-wrap
              data-jwt-output
            >
              {!decoded ? (
                <p className="font-mono text-mono-sm text-on-surface-muted">
                  {status === 'invalid'
                    ? 'The token could not be read. The message above says why.'
                    : 'The header, payload and dates will appear here.'}
                </p>
              ) : decoded.kind === 'jwe' ? (
                <div className="flex flex-col gap-md" data-jwt-jwe>
                  <div className="rounded-md border border-border bg-surface-secondary p-md">
                    <p className="text-title-sm text-on-surface">This token is encrypted (JWE)</p>
                    <p className="mt-xs text-body-sm text-on-surface-secondary">
                      Only its header can be read. The payload needs the key of the recipient.
                    </p>
                    {(decoded.alg || decoded.enc) && (
                      <p className="mt-xs font-mono text-mono-sm text-on-surface-muted">
                        {decoded.alg ? `alg: ${decoded.alg}` : ''}
                        {decoded.alg && decoded.enc ? ' · ' : ''}
                        {decoded.enc ? `enc: ${decoded.enc}` : ''}
                      </p>
                    )}
                  </div>
                  {decoded.headerJson && (
                    <section aria-label="Protected Header" className="flex flex-col gap-xs">
                      <div className="flex items-center justify-between">
                        <h3 className="text-label-md text-on-surface">Header</h3>
                        <ToolbarButton
                          icon="content_copy"
                          onClick={() =>
                            decoded.headerJson &&
                            void copyText(decoded.headerJson, 'protected JOSE header')
                          }
                        >
                          Copy header
                        </ToolbarButton>
                      </div>
                      <pre className="rounded-md border border-border bg-surface-secondary p-sm font-mono text-mono-sm whitespace-pre-wrap [overflow-wrap:anywhere] text-on-editor">
                        {decoded.headerJson}
                      </pre>
                    </section>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-md" data-jwt-jws>
                  <section
                    aria-label="Token metadata and timestamps"
                    className="flex flex-col gap-xs"
                  >
                    <div className="flex flex-wrap items-center gap-xs">
                      {decoded.alg && (
                        <span
                          className={`rounded-sm border px-xs py-0.5 font-mono text-mono-sm ${decoded.isAlgNone ? badgeTones.warning : badgeTones.neutral}`}
                        >
                          alg: {decoded.alg}
                        </span>
                      )}
                      {decoded.typ && (
                        <span
                          className={`rounded-sm border px-xs py-0.5 font-mono text-mono-sm ${badgeTones.neutral}`}
                        >
                          typ: {decoded.typ}
                        </span>
                      )}
                      <span
                        className={`rounded-sm border px-xs py-0.5 text-label-sm ${badgeTones[decoded.expirySummary.tone]}`}
                        data-jwt-expiry
                      >
                        {decoded.expirySummary.label}
                      </span>
                    </div>
                    {decoded.claims.length > 0 && (
                      <dl className="flex flex-col gap-xs rounded-md border border-border bg-surface-secondary p-sm text-body-sm">
                        {decoded.claims.map((c) => (
                          <div
                            key={c.claim}
                            className="flex flex-col gap-x-md xl:flex-row xl:items-baseline xl:justify-between"
                          >
                            <dt className="font-medium text-on-surface">{c.label}</dt>
                            <dd className="font-mono text-mono-sm text-on-surface-secondary">
                              {c.isoUtc ?? c.rawValue} ·{' '}
                              <span className="font-sans text-label-sm text-on-surface">
                                {c.statusText}
                              </span>
                            </dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </section>

                  <section aria-label="Decoded Header JSON" className="flex flex-col gap-xs">
                    <div className="flex items-center justify-between">
                      <h3 className="text-label-md text-on-surface">Header</h3>
                      <ToolbarButton
                        icon="content_copy"
                        onClick={() => void copyText(decoded.headerJson, 'header JSON')}
                        disabled={!exportable}
                        reason={exportReason}
                      >
                        Copy header
                      </ToolbarButton>
                    </div>
                    <pre
                      data-jwt-header
                      className="rounded-md border border-border bg-surface-secondary p-sm font-mono text-mono-sm whitespace-pre-wrap [overflow-wrap:anywhere] text-on-editor"
                    >
                      {decoded.headerJson}
                    </pre>
                  </section>

                  <section aria-label="Decoded Payload JSON" className="flex flex-col gap-xs">
                    <div className="flex items-center justify-between">
                      <h3 className="text-label-md text-on-surface">Payload</h3>
                      <ToolbarButton
                        icon="content_copy"
                        onClick={() => void copyText(decoded.payloadJson, 'payload JSON')}
                        disabled={!exportable}
                        reason={exportReason}
                      >
                        Copy payload
                      </ToolbarButton>
                    </div>
                    <pre
                      data-jwt-payload
                      className="rounded-md border border-border bg-surface-secondary p-sm font-mono text-mono-sm whitespace-pre-wrap [overflow-wrap:anywhere] text-on-editor"
                    >
                      {decoded.payloadJson}
                    </pre>
                  </section>

                  <section aria-label="Raw Signature" className="flex flex-col gap-xs">
                    <div className="flex items-center justify-between">
                      <h3 className="text-label-md text-on-surface">
                        Signature ({decoded.signatureBytes} bytes, not checked)
                      </h3>
                    </div>
                    <pre
                      data-jwt-signature
                      className="rounded-md border border-border bg-surface-secondary p-sm font-mono text-mono-sm break-all whitespace-pre-wrap text-on-editor"
                    >
                      {decoded.signatureRaw || '(empty)'}
                    </pre>
                  </section>
                </div>
              )}
            </div>
          </div>
        </div>

        <div
          className="flex flex-wrap items-center gap-x-lg gap-y-xs rounded-md border border-border bg-surface-secondary px-md py-sm"
          data-status-bar
        >
          <div role="status" aria-live="polite" aria-atomic="true">
            <span
              className={`inline-flex items-center gap-xs rounded-sm border px-sm py-xs text-label-sm ${badgeTones[badge.tone]}`}
              data-badge
            >
              <Icon name={badge.icon} size={14} />
              {badge.text}
            </span>
          </div>
          <dl
            className={`flex flex-wrap items-center gap-x-lg gap-y-xs font-mono text-mono-sm tabular-nums text-on-surface-secondary ${stale ? 'grayscale' : ''}`}
            data-stats
          >
            {!isEmpty && stats && (
              <div className="flex gap-xs">
                <dt>Input:</dt>
                <dd>{formatBytes(stats.inputBytes)}</dd>
              </div>
            )}
            {stats && stats.durationMs >= 1000 && (
              <div className="flex gap-xs">
                <dt>Time:</dt>
                <dd>{formatDuration(stats.durationMs)}</dd>
              </div>
            )}
          </dl>
          {!isEmpty && (
            <span className="ml-auto font-mono text-mono-sm text-on-surface-muted" data-cursor>
              Ln {cursor.line}, Col {cursor.column}
            </span>
          )}
        </div>
      </div>

      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}

export function JwtDecoder({ name, sample }: { name: string; sample: string; slug: string }) {
  const [session, setSession] = useState(0);
  return (
    <JwtWorkspaceInner
      key={session}
      name={name}
      sample={sample}
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
