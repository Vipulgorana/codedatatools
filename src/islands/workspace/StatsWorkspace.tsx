/**
 * Reusable single-input → metrics panel workspace (`template: 'stats'`).
 * Reuses CodeEditor, worker runner, file handling, manual-first auto toggle, and WorkspaceFooter.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { badgeTones, buttonClass } from '../../components/ui/variants';
import type { Engine, EngineResult } from '../../workspace/contracts';
import { checkFileSize, decodeUtf8 } from '../../workspace/files';
import { formatBytes, formatDuration } from '../../workspace/format';
import { PROVISIONAL_LIMITS, type WorkspaceLimits } from '../../workspace/limits';
import { createRunner, fromWebWorker } from '../../workspace/runner';
import { utf8ByteLength } from '../../workspace/utf8';
import { CodeEditor, type EditorHandle } from './CodeEditor';
import { useDarkMode, useHandover } from './hooks';
import { Icon } from './Icon';
import { focusMainAction, Message, StaleBadge, ToolbarButton, WorkspaceFooter } from './parts';

export interface StatsMetricCard {
  id: string;
  label: string;
  value: string;
  hint?: string;
}

export interface StatsWorkspaceConfig {
  toolName: string;
  limits?: Partial<WorkspaceLimits>;
  inputLabel: string;
  outputLabel: string;
  sampleInput: string;
  processLabel: string;
  accept: string;
  inputPlaceholder: string;
  downloadName: string;
  assumptionNote: string;
  autoPreferenceKey: string;
  formatResult: (result: EngineResult) => {
    cards: StatsMetricCard[];
    summaryText: string;
    jsonText: string;
    /** Shown below the figures. */
    details?: ReactNode;
  };
}

export function StatsWorkspace({
  config,
  inlineEngine,
  createWorker,
}: {
  config: StatsWorkspaceConfig;
  inlineEngine?: Engine<unknown>;
  createWorker: () => Worker;
}) {
  const limits: WorkspaceLimits = { ...PROVISIONAL_LIMITS, ...config.limits };
  const [session, setSession] = useState(0);
  const dark = useDarkMode();
  const editorRef = useRef<EditorHandle>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [wrap, setWrap] = useState(true);
  const [auto, setAuto] = useState<boolean>(() => {
    try {
      return localStorage.getItem(config.autoPreferenceKey) === 'true';
    } catch {
      return false;
    }
  });
  const [status, setStatus] = useState<
    'empty' | 'dirty' | 'processing' | 'success' | 'invalid' | 'cancelled' | 'failed'
  >('empty');
  const [cards, setCards] = useState<StatsMetricCard[]>([]);
  const [details, setDetails] = useState<ReactNode>(null);
  const [summaryText, setSummaryText] = useState('');
  const [jsonText, setJsonText] = useState('');
  const [inputBytes, setInputBytes] = useState(0);
  const [durationMs, setDurationMs] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copyNote, setCopyNote] = useState<string | null>(null);
  const runIdRef = useRef(0);
  const timerRef = useRef<number | undefined>(undefined);

  const runner = useMemo(
    () =>
      createRunner({
        workerThresholdBytes: limits.workerThresholdBytes,
        timeoutMs: limits.timeoutMs,
        inline: inlineEngine,
        createWorker: () => fromWebWorker(createWorker()),
      }),
    [limits.workerThresholdBytes, limits.timeoutMs, inlineEngine, createWorker],
  );

  useEffect(() => () => runner.dispose(), [runner]);

  useHandover({
    getTexts: () => [editorRef.current?.getText() ?? ''],
    receive: ({ texts, from }) => {
      if (!texts[0]) return;
      editorRef.current?.setText(texts[0]);
      if (from) setCopyNote(`Loaded the result of ${from}.`);
    },
    run: () => {
      runAnalysis();
      focusMainAction();
    },
  });

  function runAnalysis() {
    window.clearTimeout(timerRef.current);
    const text = editorRef.current?.getText() ?? '';
    const bytes = utf8ByteLength(text);
    setInputBytes(bytes);
    setCopyNote(null);

    if (text.length === 0) {
      setStatus('empty');
      setCards([]);
      setSummaryText('');
      setJsonText('');
      setErrorMsg(null);
      return;
    }
    if (bytes > limits.hardBytes) {
      setStatus('failed');
      setErrorMsg(`Input is ${formatBytes(bytes)}; the limit is ${formatBytes(limits.hardBytes)}.`);
      return;
    }

    const myRun = ++runIdRef.current;
    setStatus('processing');
    setErrorMsg(null);

    void runner
      .run(text, {}, { inputBytes: bytes, onProgress: () => undefined })
      .promise.then((out) => {
        if (myRun !== runIdRef.current) return;
        if (out.kind === 'cancelled') return setStatus('cancelled');
        if (out.kind === 'failed') {
          setStatus('failed');
          setErrorMsg(out.message);
          return;
        }
        const res = out.result;
        if (!res.ok) {
          setStatus('invalid');
          setCards([]);
          setErrorMsg(res.diagnostics[0]?.message ?? 'Unable to count input.');
          return;
        }
        const formatted = config.formatResult(res);
        setCards(formatted.cards);
        setDetails(formatted.details);
        setSummaryText(formatted.summaryText);
        setJsonText(formatted.jsonText);
        setDurationMs(out.durationMs);
        setStatus('success');
      });
  }

  function scheduleIfAuto() {
    window.clearTimeout(timerRef.current);
    const text = editorRef.current?.getText() ?? '';
    const bytes = utf8ByteLength(text);
    setInputBytes(bytes);
    setCopyNote(null);
    if (text.length === 0) {
      setStatus('empty');
      setCards([]);
      setSummaryText('');
      setJsonText('');
      setErrorMsg(null);
      return;
    }
    setStatus('dirty');
    if (auto && bytes <= limits.softBytes) {
      timerRef.current = window.setTimeout(() => runAnalysis(), limits.debounceMs);
    }
  }

  async function handleFileUpload(file: File | undefined) {
    if (!file) return;
    const tooBig = checkFileSize(file.size, limits.hardBytes);
    if (tooBig) return setErrorMsg(tooBig.message);
    const decoded = decodeUtf8(new Uint8Array(await file.arrayBuffer()));
    if (!decoded.ok) return setErrorMsg(decoded.message);
    editorRef.current?.setText(decoded.text);
  }

  async function handlePaste() {
    if (!navigator.clipboard?.readText) return;
    try {
      const clip = await navigator.clipboard.readText();
      editorRef.current?.setText(clip);
    } catch {
      setErrorMsg('Clipboard read permission denied.');
    }
  }

  async function handleCopy() {
    if (!summaryText || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopyNote('Copied summary');
    } catch {
      setCopyNote('Clipboard unavailable.');
    }
  }

  function handleDownload() {
    if (!jsonText) return;
    const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = config.downloadName;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // Counts stay visible after an edit, so they must say when they are out of date.
  const stale = cards.length > 0 && status !== 'success';
  const exportReason = stale ? 'counts are out of date' : 'no counts yet';
  const statusText = {
    empty: 'Waiting for input',
    dirty: 'Edited — not counted',
    processing: 'Counting…',
    success: 'Counted',
    invalid: 'Not counted',
    cancelled: 'Cancelled',
    failed: 'Failed',
  }[status];

  return (
    <section
      key={session}
      aria-label={`${config.toolName} workspace`}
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
            aria-disabled={status === 'processing' ? 'true' : undefined}
            onClick={() => status !== 'processing' && runAnalysis()}
            data-action="process"
          >
            <Icon name="text_fields" size={18} />
            {status === 'processing' ? 'Counting…' : config.processLabel}
          </button>

          {status === 'processing' && (
            <button
              type="button"
              className={buttonClass('secondary', 'md')}
              onClick={() => {
                runner.cancel();
                focusMainAction();
              }}
            >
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
                  localStorage.setItem(config.autoPreferenceKey, String(checked));
                } catch {
                  /* ignore */
                }
              }}
            />
            <span>Auto-count on input</span>
          </label>

          <button
            type="button"
            className={`${buttonClass('secondary', 'sm')} ml-auto`}
            onClick={() => {
              runner.cancel();
              setCards([]);
              setSummaryText('');
              setJsonText('');
              setInputBytes(0);
              setDurationMs(null);
              setErrorMsg(null);
              setCopyNote(null);
              setStatus('empty');
              setSession((s) => s + 1);
              focusMainAction();
            }}
          >
            Reset
          </button>
        </div>

        {errorMsg && <Message tone="error" role="alert" title={errorMsg} />}

        <div className="grid grid-cols-1 gap-md lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <div
            className="flex min-w-0 flex-col rounded-md border border-border bg-editor"
            data-panel="input"
          >
            <div className="flex flex-wrap items-center gap-xs rounded-t-md border-b border-border bg-surface-secondary px-sm py-xs">
              <span className="mr-auto text-label-md text-on-surface">{config.inputLabel}</span>
              <input
                ref={fileRef}
                type="file"
                aria-label={`Upload ${config.inputLabel} file`}
                accept={config.accept}
                className="sr-only"
                tabIndex={-1}
                onChange={(e) => void handleFileUpload(e.target.files?.[0])}
              />
              <ToolbarButton icon="content_paste" onClick={() => void handlePaste()}>
                Paste
              </ToolbarButton>
              <ToolbarButton icon="upload" onClick={() => fileRef.current?.click()}>
                Upload
              </ToolbarButton>
              <ToolbarButton
                icon="description"
                onClick={() => editorRef.current?.setText(config.sampleInput)}
              >
                Sample
              </ToolbarButton>
              <ToolbarButton icon="delete" onClick={() => editorRef.current?.setText('')}>
                Clear
              </ToolbarButton>
              <ToolbarButton icon="wrap_text" pressed={wrap} onClick={() => setWrap((w) => !w)}>
                Wrap
              </ToolbarButton>
            </div>
            {/* On wide screens as tall as the figures beside it. */}
            <div className="relative h-[min(48dvh,380px)] lg:h-auto lg:min-h-[380px] lg:flex-1">
              <div className="absolute inset-0">
                <CodeEditor
                  ref={editorRef}
                  label={config.inputLabel}
                  language="plain"
                  wrap={wrap}
                  dark={dark}
                  placeholder={config.inputPlaceholder}
                  highlightMaxChars={limits.highlightMaxChars}
                  onChange={() => scheduleIfAuto()}
                  onSubmit={() => runAnalysis()}
                />
              </div>
            </div>
          </div>

          <div
            className="flex min-w-0 flex-col rounded-md border border-border bg-surface-secondary"
            data-panel="output"
          >
            <div className="flex flex-wrap items-center gap-xs rounded-t-md border-b border-border px-md py-xs">
              <span className="mr-auto flex flex-wrap items-center gap-sm text-label-md text-on-surface">
                {config.outputLabel}
                {stale && <StaleBadge />}
              </span>
              <ToolbarButton
                icon="content_copy"
                disabled={cards.length === 0 || stale}
                reason={exportReason}
                onClick={() => void handleCopy()}
              >
                Copy summary
              </ToolbarButton>
              <ToolbarButton
                icon="download"
                disabled={!jsonText || stale}
                reason={exportReason}
                onClick={handleDownload}
              >
                Download JSON
              </ToolbarButton>
            </div>

            <div className="flex flex-1 flex-col gap-md p-md">
              {cards.length === 0 ? (
                <p className="text-body-sm text-on-surface-muted">
                  Enter text or load Sample, then click {config.processLabel}.
                </p>
              ) : (
                <dl className={`grid grid-cols-2 gap-sm ${stale ? 'grayscale' : ''}`}>
                  {cards.map((c) => (
                    <div
                      key={c.id}
                      className="flex flex-col gap-xs rounded-base border border-border bg-surface p-sm"
                      data-stat-id={c.id}
                    >
                      <dt className="text-label-sm text-on-surface-secondary">{c.label}</dt>
                      <dd className="font-mono text-title-md text-on-surface tabular-nums">
                        {c.value}
                      </dd>
                      {c.hint && <dd className="text-body-sm text-on-surface-muted">{c.hint}</dd>}
                    </div>
                  ))}
                </dl>
              )}

              {cards.length > 0 && details && (
                <div className={stale ? 'grayscale' : ''}>{details}</div>
              )}

              <p className="mt-auto text-body-sm text-on-surface-secondary">
                {config.assumptionNote}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-md rounded-md border border-border bg-surface-secondary px-md py-xs text-mono-sm text-on-surface-secondary">
          <span
            role="status"
            aria-live="polite"
            className={`rounded-sm border px-xs py-0.5 text-label-sm ${
              status === 'success' ? badgeTones.success : badgeTones.neutral
            }`}
          >
            {statusText}
          </span>
          <span className="font-mono tabular-nums">Input: {formatBytes(inputBytes)}</span>
          {durationMs !== null && (
            <span className="font-mono tabular-nums">Time: {formatDuration(durationMs)}</span>
          )}
          <span
            role="status"
            className={copyNote ? 'ml-auto text-label-md text-primary' : 'sr-only'}
          >
            {copyNote}
          </span>
        </div>
      </div>

      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
