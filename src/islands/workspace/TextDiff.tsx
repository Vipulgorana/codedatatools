import { useEffect, useMemo, useRef, useState } from 'react';
import textDiffTool from '../../registry/tools/text-diff';
import { engine, type DiffGranularity, type TextDiffData } from '../../engines/text-diff';
import type { Engine } from '../../workspace/contracts';
import { badgeTones, buttonClass } from '../../components/ui/variants';
import { checkFileSize, decodeUtf8 } from '../../workspace/files';
import { formatBytes, formatDuration } from '../../workspace/format';
import { PROVISIONAL_LIMITS, type WorkspaceLimits } from '../../workspace/limits';
import { createRunner, fromWebWorker } from '../../workspace/runner';
import { utf8ByteLength } from '../../workspace/utf8';
import { CompareEditors } from './CompareEditors';
import type { EditorHandle } from './CodeEditor';
import { useDarkMode } from './hooks';
import { Icon } from './Icon';
import { BarSelect } from './OptionsBar';
import {
  Announcer,
  focusMainAction,
  Message,
  StaleBadge,
  StatusRegion,
  ToolbarButton,
  WorkspaceFooter,
} from './parts';

const AUTO_KEY = 'cdt:ws:text-diff';

const SAMPLE_LEFT = `name: CodeDataTools
version: 1.0.0
features:
  - json-minifier
  - xml-formatter
note: Runs strictly in your browser.`;

const SAMPLE_RIGHT = `name: CodeDataTools
version: 1.2.0
features:
  - json-minifier
  - xml-formatter
  - text-diff
note: Runs strictly in your browser without uploads.`;

const ROW_BADGE: Record<'added' | 'removed' | 'changed' | 'equal', { text: string; cls: string }> =
  {
    added: { text: '+ Added', cls: badgeTones.success },
    removed: { text: '- Removed', cls: badgeTones.error },
    changed: { text: '~ Changed', cls: badgeTones.warning },
    equal: { text: '= Equal', cls: badgeTones.neutral },
  };

/**
 * Plain-text Myers diff island (`template: 'compare'`).
 * Reuses `CompareEditors` and renders diff output strictly as escaped text nodes:
 * side-by-side at >= lg (1024px) and unified below lg.
 */
export function TextDiff({ name }: { name: string; sample: string; slug: string }) {
  const limits: WorkspaceLimits = { ...PROVISIONAL_LIMITS, ...textDiffTool.limits };
  const [session, setSession] = useState(0);
  const dark = useDarkMode();
  const leftRef = useRef<EditorHandle>(null);
  const rightRef = useRef<EditorHandle>(null);
  const leftFileRef = useRef<HTMLInputElement>(null);
  const rightFileRef = useRef<HTMLInputElement>(null);

  const [granularity, setGranularity] = useState<DiffGranularity>('line');
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);
  const [ignoreCase, setIgnoreCase] = useState(false);
  const [showUnchanged, setShowUnchanged] = useState(true);
  const [wrap, setWrap] = useState(true);
  const [auto, setAuto] = useState<boolean>(() => {
    try {
      return localStorage.getItem(AUTO_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [status, setStatus] = useState<
    'empty' | 'dirty' | 'processing' | 'success' | 'invalid' | 'cancelled' | 'failed'
  >('empty');
  const [diffData, setDiffData] = useState<TextDiffData | null>(null);
  const [unifiedOutput, setUnifiedOutput] = useState('');
  const [warningMsg, setWarningMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [durationMs, setDurationMs] = useState<number | null>(null);
  const [activeDiffIdx, setActiveDiffIdx] = useState(-1);
  const [copyNote, setCopyNote] = useState<string | null>(null);

  /** Auto-compare is on, but the inputs are too large to compare on every pause in typing. */
  const [autoPaused, setAutoPaused] = useState(false);
  const runIdRef = useRef(0);
  const timerRef = useRef<number | undefined>(undefined);

  const runner = useMemo(
    () =>
      createRunner({
        workerThresholdBytes: limits.workerThresholdBytes,
        timeoutMs: limits.timeoutMs,
        inline: engine as Engine<unknown>,
        createWorker: () =>
          fromWebWorker(
            new Worker(new URL('../../engines/text-diff/worker.ts', import.meta.url), {
              type: 'module',
            }),
          ),
      }),
    [limits.workerThresholdBytes, limits.timeoutMs],
  );

  useEffect(() => () => runner.dispose(), [runner]);

  function runCompare(nextOpts?: {
    granularity?: DiffGranularity;
    ignoreWhitespace?: boolean;
    ignoreCase?: boolean;
  }) {
    window.clearTimeout(timerRef.current);
    setAutoPaused(false);
    setCopyNote(null);
    const leftText = leftRef.current?.getText() ?? '';
    const rightText = rightRef.current?.getText() ?? '';

    if (leftText.length === 0 && rightText.length === 0) {
      setStatus('empty');
      setDiffData(null);
      setUnifiedOutput('');
      setWarningMsg(null);
      setErrorMsg(null);
      return;
    }

    const totalBytes = utf8ByteLength(leftText) + utf8ByteLength(rightText);
    if (totalBytes > limits.hardBytes) {
      setStatus('failed');
      setErrorMsg(
        `Combined inputs are ${formatBytes(totalBytes)}; the limit is ${formatBytes(limits.hardBytes)}.`,
      );
      return;
    }

    const myRun = ++runIdRef.current;
    setStatus('processing');
    setErrorMsg(null);
    setWarningMsg(null);

    const payload = JSON.stringify({ left: leftText, right: rightText });
    const opts = {
      granularity: nextOpts?.granularity ?? granularity,
      ignoreWhitespace: nextOpts?.ignoreWhitespace ?? ignoreWhitespace,
      ignoreCase: nextOpts?.ignoreCase ?? ignoreCase,
    };

    void runner
      .run(payload, opts, { inputBytes: totalBytes, onProgress: () => undefined })
      .promise.then((outcome) => {
        if (myRun !== runIdRef.current) return;
        if (outcome.kind === 'cancelled') return setStatus('cancelled');
        if (outcome.kind === 'failed') {
          setStatus('failed');
          setErrorMsg(outcome.message);
          return;
        }
        const res = outcome.result;
        if (!res.ok || !res.data) {
          setStatus('invalid');
          setDiffData(null);
          setUnifiedOutput('');
          setErrorMsg(res.diagnostics[0]?.message ?? 'Unable to compare inputs.');
          return;
        }
        const data = res.data as TextDiffData;
        setDiffData(data);
        setUnifiedOutput(res.output ?? '');
        setWarningMsg(res.diagnostics.find((d) => d.severity !== 'error')?.message ?? null);
        setDurationMs(outcome.durationMs);
        setActiveDiffIdx(data.sideRows.findIndex((r) => r.kind !== 'equal'));
        setStatus('success');
      });
  }

  function scheduleIfAuto() {
    window.clearTimeout(timerRef.current);
    setStatus('dirty');
    if (!auto) return;
    timerRef.current = window.setTimeout(() => {
      const bytes =
        utf8ByteLength(leftRef.current?.getText() ?? '') +
        utf8ByteLength(rightRef.current?.getText() ?? '');
      if (bytes > limits.softBytes) setAutoPaused(true);
      else runCompare();
    }, limits.debounceMs);
  }

  async function handleFileUpload(target: 'left' | 'right', file: File | undefined) {
    if (!file) return;
    const tooBig = checkFileSize(file.size, Math.floor(limits.hardBytes / 2));
    if (tooBig) return setErrorMsg(tooBig.message);
    const decoded = decodeUtf8(new Uint8Array(await file.arrayBuffer()));
    if (!decoded.ok) return setErrorMsg(decoded.message);
    if (target === 'left') leftRef.current?.setText(decoded.text);
    else rightRef.current?.setText(decoded.text);
  }

  async function handleCopyDiff() {
    if (!unifiedOutput || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(unifiedOutput);
      setCopyNote('Copied diff');
    } catch {
      setCopyNote('Clipboard unavailable.');
    }
  }

  function handleDownloadDiff() {
    if (!unifiedOutput) return;
    const blob = new Blob([unifiedOutput + '\n'], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'changes.diff';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const visibleRows = useMemo(() => {
    if (!diffData) return [];
    return showUnchanged ? diffData.sideRows : diffData.sideRows.filter((r) => r.kind !== 'equal');
  }, [diffData, showUnchanged]);

  const changedIndices = useMemo(
    () => visibleRows.map((r, i) => (r.kind !== 'equal' ? i : -1)).filter((i) => i >= 0),
    [visibleRows],
  );

  // The results below stay visible after an edit, so they must say when they are out of date.
  const stale = diffData !== null && status !== 'success';
  const announcement = stale
    ? 'Comparison is out of date'
    : diffData
      ? `Added: ${diffData.summary.added}. Removed: ${diffData.summary.removed}. Changed: ${diffData.summary.changed}. Unchanged: ${diffData.summary.unchanged}.`
      : '';
  const exportReason = stale ? 'diff is out of date' : 'no diff output';

  function stepDiff(delta: -1 | 1) {
    if (changedIndices.length === 0) return;
    const pos = changedIndices.indexOf(activeDiffIdx);
    const nextPos = pos < 0 ? 0 : (pos + delta + changedIndices.length) % changedIndices.length;
    const next = changedIndices[nextPos];
    if (next !== undefined) setActiveDiffIdx(next);
  }

  return (
    <section
      key={session}
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={status}
      data-stale={stale ? 'true' : 'false'}
    >
      <div className="cdt-card">
        <div
          role="group"
          aria-label="Comparison controls"
          className="flex flex-wrap items-center gap-sm rounded-md border border-border bg-surface-secondary p-sm"
        >
          <button
            type="button"
            className={buttonClass('primary', 'md')}
            onClick={() => status !== 'processing' && runCompare()}
            aria-disabled={status === 'processing' ? 'true' : undefined}
            data-action="process"
          >
            <Icon name="difference" size={18} />
            {status === 'processing' ? 'Comparing…' : 'Compare Text'}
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

          <BarSelect
            label="Granularity"
            value={granularity}
            onChange={(picked) => {
              const g = picked as DiffGranularity;
              setGranularity(g);
              if (status === 'success') runCompare({ granularity: g });
            }}
          >
            <option value="line">Line</option>
            <option value="word">Word</option>
            <option value="char">Character</option>
          </BarSelect>

          <label className="inline-flex min-h-control cursor-pointer items-center gap-sm rounded-base border border-border-input bg-surface px-md text-label-md text-on-surface select-none">
            <input
              type="checkbox"
              className="cdt-switch"
              checked={ignoreWhitespace}
              onChange={(e) => {
                setIgnoreWhitespace(e.target.checked);
                if (status === 'success') runCompare({ ignoreWhitespace: e.target.checked });
              }}
            />
            <span>Ignore whitespace</span>
          </label>

          <label className="inline-flex min-h-control cursor-pointer items-center gap-sm rounded-base border border-border-input bg-surface px-md text-label-md text-on-surface select-none">
            <input
              type="checkbox"
              className="cdt-switch"
              checked={ignoreCase}
              onChange={(e) => {
                setIgnoreCase(e.target.checked);
                if (status === 'success') runCompare({ ignoreCase: e.target.checked });
              }}
            />
            <span>Ignore case</span>
          </label>

          <label className="inline-flex min-h-control cursor-pointer items-center gap-sm rounded-base border border-border-input bg-surface px-md text-label-md text-on-surface select-none">
            <input
              type="checkbox"
              className="cdt-switch"
              checked={auto}
              onChange={(e) => {
                setAuto(e.target.checked);
                if (!e.target.checked) setAutoPaused(false);
                try {
                  localStorage.setItem(AUTO_KEY, String(e.target.checked));
                } catch {
                  /* ignore */
                }
              }}
            />
            <span>Auto-compare</span>
          </label>

          <button
            type="button"
            className={`${buttonClass('secondary', 'sm')} ml-auto`}
            onClick={() => {
              leftRef.current?.setText(SAMPLE_LEFT);
              rightRef.current?.setText(SAMPLE_RIGHT);
            }}
          >
            Sample pair
          </button>

          <button
            type="button"
            className={buttonClass('secondary', 'sm')}
            onClick={() => {
              runner.cancel();
              setDiffData(null);
              setUnifiedOutput('');
              setWarningMsg(null);
              setErrorMsg(null);
              setCopyNote(null);
              setAutoPaused(false);
              setStatus('empty');
              setSession((s) => s + 1);
              focusMainAction();
            }}
          >
            Reset
          </button>
        </div>

        {errorMsg && <Message tone="error" role="alert" title={errorMsg} />}
        <StatusRegion>
          {autoPaused && (
            <Message tone="warning" title="Auto-compare is paused for these large inputs">
              Press “Compare Text” to compare them (Auto-compare pauses above{' '}
              {formatBytes(limits.softBytes)} for both together).
            </Message>
          )}
          {!errorMsg && warningMsg && <Message tone="warning" title={warningMsg} />}
        </StatusRegion>
        <Announcer message={announcement} />

        <CompareEditors
          leftRef={leftRef}
          rightRef={rightRef}
          leftFileRef={leftFileRef}
          rightFileRef={rightFileRef}
          leftLabel="Original text"
          rightLabel="Modified text"
          leftUploadAriaLabel="Upload Original text file"
          rightUploadAriaLabel="Upload Modified text file"
          leftPlaceholder="Paste original text…"
          rightPlaceholder="Paste modified text…"
          accept=".txt,.md,.log,.csv,.diff,.patch,text/plain"
          language="plain"
          wrap={wrap}
          dark={dark}
          highlightMaxChars={limits.highlightMaxChars}
          onToggleWrap={() => setWrap((w) => !w)}
          onUpload={(target, file) => void handleFileUpload(target, file)}
          onChange={() => scheduleIfAuto()}
          onSubmit={() => runCompare()}
        />

        {diffData && (
          <div
            className="flex flex-col gap-sm rounded-md border border-border bg-surface-secondary p-md"
            data-diff-results
          >
            <div className="flex flex-wrap items-center gap-md">
              {stale && <StaleBadge />}
              <div className="font-mono text-mono-sm text-on-surface">
                Added: {diffData.summary.added} · Removed: {diffData.summary.removed} · Changed:{' '}
                {diffData.summary.changed} · Unchanged: {diffData.summary.unchanged}
                {durationMs !== null ? ` · Time: ${formatDuration(durationMs)}` : ''}
              </div>

              <label className="inline-flex min-h-control items-center gap-xs text-label-md">
                <input
                  type="checkbox"
                  className="cdt-switch"
                  checked={showUnchanged}
                  onChange={(e) => setShowUnchanged(e.target.checked)}
                />
                <span>Show unchanged</span>
              </label>

              <div className="ml-auto flex flex-wrap items-center gap-xs">
                <ToolbarButton
                  icon="content_copy"
                  disabled={!unifiedOutput || stale}
                  reason={exportReason}
                  onClick={() => void handleCopyDiff()}
                >
                  Copy diff
                </ToolbarButton>
                <ToolbarButton
                  icon="download"
                  disabled={!unifiedOutput || stale}
                  reason={exportReason}
                  onClick={handleDownloadDiff}
                >
                  Download
                </ToolbarButton>
                <button
                  type="button"
                  className={buttonClass('secondary', 'sm')}
                  disabled={changedIndices.length === 0}
                  onClick={() => stepDiff(-1)}
                >
                  Previous diff
                </button>
                <button
                  type="button"
                  className={buttonClass('secondary', 'sm')}
                  disabled={changedIndices.length === 0}
                  onClick={() => stepDiff(1)}
                >
                  Next diff
                </button>
              </div>
            </div>

            <p role="status" className={copyNote ? 'text-label-md text-primary' : 'sr-only'}>
              {copyNote}
            </p>

            {visibleRows.length === 0 ? (
              <p className="text-body-md text-on-surface-secondary">
                No differences detected under the active comparison options.
              </p>
            ) : diffData.granularity === 'line' ? (
              <>
                {/* Desktop (>= lg): side-by-side escaped line columns */}
                <ul
                  className={`hidden max-h-[420px] flex-col gap-xs overflow-y-auto lg:flex ${stale ? 'grayscale' : ''}`}
                  // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
                  tabIndex={0} // scrollable, so it needs keyboard access
                  aria-label="Side-by-side text diff"
                  data-diff-view="side-by-side"
                >
                  {visibleRows.map((row, idx) => {
                    const badge = ROW_BADGE[row.kind];
                    const active = idx === activeDiffIdx;
                    return (
                      <li
                        key={`sbs-${idx}`}
                        data-diff-kind={row.kind}
                        data-active-diff={active ? 'true' : 'false'}
                        aria-current={active ? 'true' : undefined}
                        className={`grid grid-cols-[5rem_minmax(0,1fr)_minmax(0,1fr)] items-start gap-sm rounded-base border p-xs font-mono text-mono-sm ${
                          active
                            ? 'border-primary bg-primary-container/20'
                            : 'border-border bg-surface'
                        }`}
                      >
                        <span
                          className={`inline-flex w-fit items-center rounded-sm border px-xs py-0.5 text-label-sm ${badge.cls}`}
                        >
                          {badge.text}
                        </span>
                        <div className="flex min-w-0 gap-xs [overflow-wrap:anywhere]">
                          <span className="w-7 shrink-0 text-right text-on-surface-muted tabular-nums">
                            {row.leftLine ?? ''}
                          </span>
                          <span className="whitespace-pre-wrap text-on-surface">
                            {row.kind === 'removed' || row.kind === 'changed'
                              ? `- ${row.leftText}`
                              : row.leftText}
                          </span>
                        </div>
                        <div className="flex min-w-0 gap-xs [overflow-wrap:anywhere]">
                          <span className="w-7 shrink-0 text-right text-on-surface-muted tabular-nums">
                            {row.rightLine ?? ''}
                          </span>
                          <span className="whitespace-pre-wrap text-on-surface">
                            {row.kind === 'added' || row.kind === 'changed'
                              ? `+ ${row.rightText}`
                              : row.rightText}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {/* Mobile / tablet (< lg): stacked unified diff */}
                <ul
                  className={`flex max-h-[420px] flex-col gap-xs overflow-y-auto lg:hidden ${stale ? 'grayscale' : ''}`}
                  // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
                  tabIndex={0}
                  aria-label="Unified text diff"
                  data-diff-view="unified"
                >
                  {visibleRows.map((row, idx) => {
                    const badge = ROW_BADGE[row.kind];
                    const active = idx === activeDiffIdx;
                    return (
                      <li
                        key={`uni-${idx}`}
                        data-diff-kind={row.kind}
                        data-active-diff={active ? 'true' : 'false'}
                        aria-current={active ? 'true' : undefined}
                        className={`flex flex-col gap-xs rounded-base border p-xs font-mono text-mono-sm [overflow-wrap:anywhere] ${
                          active
                            ? 'border-primary bg-primary-container/20'
                            : 'border-border bg-surface'
                        }`}
                      >
                        <span
                          className={`inline-flex w-fit items-center rounded-sm border px-xs py-0.5 text-label-sm ${badge.cls}`}
                        >
                          {badge.text}
                        </span>
                        {row.leftLine !== undefined && (
                          <div className="whitespace-pre-wrap text-on-surface">
                            {row.kind === 'equal' ? `  ${row.leftText}` : `- ${row.leftText}`}
                          </div>
                        )}
                        {row.rightLine !== undefined && row.kind !== 'equal' && (
                          <div className="whitespace-pre-wrap text-on-surface">
                            + {row.rightText}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : (
              /* Word / Character inline token diff rendered strictly as escaped text spans */
              <div
                role="region"
                aria-label="Inline text diff"
                // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
                tabIndex={0}
                className={`max-h-[420px] overflow-y-auto rounded-base border border-border bg-editor p-md font-mono text-mono-sm whitespace-pre-wrap [overflow-wrap:anywhere] text-on-editor ${stale ? 'grayscale' : ''}`}
                data-diff-view={diffData.granularity}
              >
                {diffData.ops.map((op, idx) => {
                  if (op.kind === 'equal') return <span key={idx}>{op.value}</span>;
                  if (op.kind === 'delete') {
                    return (
                      <del
                        key={idx}
                        className="rounded-xs bg-error-container px-0.5 text-on-error-container line-through"
                      >
                        {op.value}
                      </del>
                    );
                  }
                  return (
                    <ins
                      key={idx}
                      className="rounded-xs bg-success-container px-0.5 text-on-success-container underline"
                    >
                      {op.value}
                    </ins>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
