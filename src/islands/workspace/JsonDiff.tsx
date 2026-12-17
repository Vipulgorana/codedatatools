import { useEffect, useMemo, useRef, useState } from 'react';
import diffTool from '../../registry/tools/json-diff';
import {
  engine,
  type DiffEntry,
  type DiffNumericMode,
  type DiffSummary,
} from '../../engines/json-diff';
import type { Diagnostic, Engine } from '../../workspace/contracts';
import { formatBytes, formatDuration } from '../../workspace/format';
import { createRunner, fromWebWorker } from '../../workspace/runner';
import { badgeTones, buttonClass } from '../../components/ui/variants';
import { checkFileSize, decodeUtf8 } from '../../workspace/files';
import { PROVISIONAL_LIMITS, type WorkspaceLimits } from '../../workspace/limits';
import { utf8ByteLength } from '../../workspace/utf8';
import { CodeEditor, type EditorHandle } from './CodeEditor';
import { useDarkMode } from './hooks';
import { Icon } from './Icon';
import { ToolbarButton, WorkspaceFooter } from './parts';

const AUTO_KEY = 'cdt:ws:json-diff';

const SAMPLE_LEFT = `{
  "service": "billing",
  "version": 1,
  "timeoutMs": 2500,
  "features": ["csv", "xml"],
  "precision": 1.0
}`;
const SAMPLE_RIGHT = JSON.stringify(
  {
    features: ['csv', 'yaml', 'xml'],
    service: 'billing',
    version: 2,
    precision: 1,
    region: 'eu-west',
  },
  null,
  2,
);

const BADGE_LABEL: Record<DiffEntry['kind'], { text: string; cls: string }> = {
  added: { text: '+ Added', cls: badgeTones.success },
  removed: { text: '- Removed', cls: badgeTones.error },
  changed: { text: '~ Changed', cls: badgeTones.warning },
  unchanged: { text: '= Same', cls: badgeTones.neutral },
};

/**
 * Structural JSON Diff island (`template: 'compare'`).
 * Two independently editable CodeMirror editors + bounded worker structural diff with diff
 * navigation, non-color indicators, duplicate-key pairing, and semantic options.
 */
export function JsonDiff({ name }: { name: string; sample: string; slug: string }) {
  const limits: WorkspaceLimits = { ...PROVISIONAL_LIMITS, ...diffTool.limits };
  const [session, setSession] = useState(0);
  const dark = useDarkMode();
  const leftRef = useRef<EditorHandle>(null);
  const rightRef = useRef<EditorHandle>(null);
  const leftFileRef = useRef<HTMLInputElement>(null);
  const rightFileRef = useRef<HTMLInputElement>(null);

  const [ignoreKeyOrder, setIgnoreKeyOrder] = useState(true);
  const [numericMode, setNumericMode] = useState<DiffNumericMode>('exact-text');
  const [showUnchanged, setShowUnchanged] = useState(false);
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
  const [entries, setEntries] = useState<DiffEntry[]>([]);
  const [summary, setSummary] = useState<DiffSummary | null>(null);
  const [diagnostics, setDiagnostics] = useState<Diagnostic[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [durationMs, setDurationMs] = useState<number | null>(null);
  const [activeDiffIdx, setActiveDiffIdx] = useState<number>(-1);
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
            new Worker(new URL('../../engines/json-diff/worker.ts', import.meta.url), {
              type: 'module',
            }),
          ),
      }),
    [limits.workerThresholdBytes, limits.timeoutMs],
  );

  useEffect(() => () => runner.dispose(), [runner]);

  function runCompare(nextOpts?: { ignoreKeyOrder?: boolean; numericMode?: DiffNumericMode }) {
    window.clearTimeout(timerRef.current);
    const leftText = leftRef.current?.getText() ?? '';
    const rightText = rightRef.current?.getText() ?? '';
    if (!leftText.trim() && !rightText.trim()) {
      setStatus('empty');
      setEntries([]);
      setSummary(null);
      setDiagnostics([]);
      setErrorMsg(null);
      return;
    }
    if (!leftText.trim() || !rightText.trim()) {
      setStatus('invalid');
      setErrorMsg('Provide JSON in both Left and Right editors before comparing.');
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
    const payload = JSON.stringify({ left: leftText, right: rightText });

    void runner
      .run(
        payload,
        {
          ignoreKeyOrder: nextOpts?.ignoreKeyOrder ?? ignoreKeyOrder,
          numericMode: nextOpts?.numericMode ?? numericMode,
          format: 'json-diff',
        },
        { inputBytes: totalBytes, onProgress: () => undefined },
      )
      .promise.then((outcome) => {
        if (myRun !== runIdRef.current) return;
        if (outcome.kind === 'cancelled') return setStatus('cancelled');
        if (outcome.kind === 'failed') {
          setStatus('failed');
          setErrorMsg(outcome.message);
          return;
        }
        const res = outcome.result;
        setDiagnostics(res.diagnostics);
        if (!res.ok || !res.output) {
          setStatus('invalid');
          setSummary(null);
          setEntries([]);
          setErrorMsg(res.diagnostics[0]?.message ?? 'Invalid JSON input.');
          return;
        }
        const data = JSON.parse(res.output) as { entries: DiffEntry[]; summary: DiffSummary };
        setEntries(data.entries);
        setSummary(data.summary);
        setDurationMs(outcome.durationMs);
        setActiveDiffIdx(data.entries.findIndex((e) => e.kind !== 'unchanged'));
        setStatus('success');
      });
  }

  function scheduleIfAuto() {
    window.clearTimeout(timerRef.current);
    setStatus('dirty');
    if (auto) {
      timerRef.current = window.setTimeout(() => runCompare(), limits.debounceMs);
    }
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

  const visibleEntries = useMemo(
    () => (showUnchanged ? entries : entries.filter((e) => e.kind !== 'unchanged')),
    [entries, showUnchanged],
  );
  const changedIndices = useMemo(
    () => visibleEntries.map((e, i) => (e.kind !== 'unchanged' ? i : -1)).filter((i) => i >= 0),
    [visibleEntries],
  );

  function stepDiff(delta: -1 | 1) {
    if (changedIndices.length === 0) return;
    const pos = changedIndices.indexOf(activeDiffIdx);
    const nextPos = pos < 0 ? 0 : (pos + delta + changedIndices.length) % changedIndices.length;
    const nextIdx = changedIndices[nextPos];
    if (nextIdx !== undefined) setActiveDiffIdx(nextIdx);
  }

  return (
    <section
      key={session}
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={status}
    >
      <div
        role="group"
        aria-label="Comparison controls"
        className="flex flex-wrap items-center gap-sm rounded-md border border-border bg-surface-secondary p-sm"
      >
        <button
          type="button"
          className={buttonClass('primary', 'md')}
          onClick={() => runCompare()}
          disabled={status === 'processing'}
          data-action="process"
        >
          <Icon name="difference" size={18} />
          {status === 'processing' ? 'Comparing…' : 'Compare JSON'}
        </button>
        {status === 'processing' && (
          <button
            type="button"
            className={buttonClass('secondary', 'md')}
            onClick={() => runner.cancel()}
          >
            Cancel
          </button>
        )}
        <label className="inline-flex min-h-8 items-center gap-sm rounded-base border border-border-input bg-surface px-md text-label-md text-on-surface">
          <span className="text-on-surface-secondary">Numbers</span>
          <select
            aria-label="Numeric comparison mode"
            className="rounded-sm bg-surface py-xs text-label-md text-on-surface"
            value={numericMode}
            onChange={(e) => {
              const mode = e.target.value as DiffNumericMode;
              setNumericMode(mode);
              if (status === 'success') runCompare({ numericMode: mode });
            }}
          >
            <option value="exact-text">Exact text (1.0 ≠ 1)</option>
            <option value="numeric-value">Numeric value (1.0 == 1)</option>
          </select>
        </label>
        <label className="inline-flex min-h-8 cursor-pointer items-center gap-sm rounded-base border border-border-input bg-surface px-md text-label-md text-on-surface select-none">
          <input
            type="checkbox"
            className="size-4"
            checked={ignoreKeyOrder}
            onChange={(e) => {
              setIgnoreKeyOrder(e.target.checked);
              if (status === 'success') runCompare({ ignoreKeyOrder: e.target.checked });
            }}
          />
          <span>Ignore key order</span>
        </label>
        <label className="inline-flex min-h-8 cursor-pointer items-center gap-sm rounded-base border border-border-input bg-surface px-md text-label-md text-on-surface select-none">
          <input
            type="checkbox"
            className="size-4"
            checked={auto}
            onChange={(e) => {
              setAuto(e.target.checked);
              try {
                localStorage.setItem(AUTO_KEY, String(e.target.checked));
              } catch {
                /* ignore storage restrictions */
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
            setEntries([]);
            setSummary(null);
            setDiagnostics([]);
            setErrorMsg(null);
            setStatus('empty');
            setSession((s) => s + 1);
          }}
        >
          Reset
        </button>
      </div>

      {(errorMsg || diagnostics.some((d) => d.severity !== 'error')) && (
        <div
          role={errorMsg ? 'alert' : 'status'}
          className={`rounded-md border px-md py-sm text-body-sm ${errorMsg ? badgeTones.error : badgeTones.warning}`}
        >
          {errorMsg ?? diagnostics.find((d) => d.severity !== 'error')?.message}
        </div>
      )}

      <div className="grid grid-cols-1 gap-md lg:grid-cols-2">
        <div
          className="flex min-w-0 flex-col rounded-md border border-border bg-editor"
          data-panel="left"
        >
          <div className="flex flex-wrap items-center gap-xs rounded-t-md border-b border-border bg-surface-secondary px-sm py-xs">
            <span className="mr-auto text-label-md text-on-surface">Left JSON (Original)</span>
            <input
              ref={leftFileRef}
              type="file"
              aria-label="Upload Left JSON file"
              accept=".json,application/json,text/plain"
              className="sr-only"
              tabIndex={-1}
              onChange={(e) => void handleFileUpload('left', e.target.files?.[0])}
            />
            <ToolbarButton icon="upload" onClick={() => leftFileRef.current?.click()}>
              Upload Left
            </ToolbarButton>
            <ToolbarButton icon="delete" onClick={() => leftRef.current?.setText('')}>
              Clear Left
            </ToolbarButton>
          </div>
          <div className="h-[min(40dvh,340px)]">
            <CodeEditor
              ref={leftRef}
              label="Left JSON (Original)"
              language="json"
              wrap={wrap}
              dark={dark}
              placeholder="Paste original JSON…"
              highlightMaxChars={limits.highlightMaxChars}
              onChange={() => scheduleIfAuto()}
              onSubmit={() => runCompare()}
            />
          </div>
        </div>

        <div
          className="flex min-w-0 flex-col rounded-md border border-border bg-editor"
          data-panel="right"
        >
          <div className="flex flex-wrap items-center gap-xs rounded-t-md border-b border-border bg-surface-secondary px-sm py-xs">
            <span className="mr-auto text-label-md text-on-surface">Right JSON (Modified)</span>
            <input
              ref={rightFileRef}
              type="file"
              aria-label="Upload Right JSON file"
              accept=".json,application/json,text/plain"
              className="sr-only"
              tabIndex={-1}
              onChange={(e) => void handleFileUpload('right', e.target.files?.[0])}
            />
            <ToolbarButton icon="upload" onClick={() => rightFileRef.current?.click()}>
              Upload Right
            </ToolbarButton>
            <ToolbarButton icon="delete" onClick={() => rightRef.current?.setText('')}>
              Clear Right
            </ToolbarButton>
            <ToolbarButton icon="wrap_text" pressed={wrap} onClick={() => setWrap((w) => !w)}>
              Wrap
            </ToolbarButton>
          </div>
          <div className="h-[min(40dvh,340px)]">
            <CodeEditor
              ref={rightRef}
              label="Right JSON (Modified)"
              language="json"
              wrap={wrap}
              dark={dark}
              placeholder="Paste modified JSON…"
              highlightMaxChars={limits.highlightMaxChars}
              onChange={() => scheduleIfAuto()}
              onSubmit={() => runCompare()}
            />
          </div>
        </div>
      </div>

      {summary && (
        <div
          className="flex flex-col gap-sm rounded-md border border-border bg-surface-secondary p-md"
          data-diff-results
        >
          <div className="flex flex-wrap items-center gap-md">
            <div
              role="status"
              aria-live="polite"
              className="font-mono text-mono-sm text-on-surface"
            >
              Added: {summary.added} · Removed: {summary.removed} · Changed: {summary.changed} ·
              Unchanged: {summary.unchanged}
              {durationMs !== null ? ` · Time: ${formatDuration(durationMs)}` : ''}
            </div>
            <label className="inline-flex items-center gap-xs text-label-md">
              <input
                type="checkbox"
                className="size-4"
                checked={showUnchanged}
                onChange={(e) => setShowUnchanged(e.target.checked)}
              />
              <span>Show unchanged</span>
            </label>
            <div className="ml-auto flex items-center gap-xs">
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

          {visibleEntries.length === 0 ? (
            <p className="text-body-md text-on-surface-secondary">
              No structural differences detected under the current comparison options.
            </p>
          ) : (
            <ul
              className="flex max-h-[380px] flex-col gap-xs overflow-y-auto"
              aria-label="Diff entries"
            >
              {visibleEntries.map((entry, idx) => {
                const badge = BADGE_LABEL[entry.kind];
                const isActive = idx === activeDiffIdx;
                return (
                  <li
                    key={`${entry.path}-${idx}`}
                    data-diff-kind={entry.kind}
                    data-active-diff={isActive ? 'true' : 'false'}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveDiffIdx(idx)}
                      className={`grid w-full cursor-pointer grid-cols-1 gap-sm rounded-base border p-sm text-left font-mono text-mono-sm lg:grid-cols-[auto_minmax(140px,1fr)_minmax(0,1fr)_minmax(0,1fr)] ${isActive ? 'border-primary bg-primary-container text-on-primary-container' : 'border-border bg-surface hover:bg-surface-secondary'}`}
                    >
                      <span
                        className={`inline-flex w-fit items-center rounded-sm border px-xs py-0.5 text-label-sm ${badge.cls}`}
                      >
                        {badge.text}
                      </span>
                      <span
                        className={`break-all font-semibold ${isActive ? 'text-on-primary-container' : 'text-on-surface'}`}
                      >
                        {entry.path}
                      </span>
                      <span
                        className={`break-all ${isActive ? 'text-on-primary-container' : 'text-on-surface-secondary'}`}
                      >
                        {entry.leftValue !== undefined ? `Left: ${entry.leftValue}` : 'Left: —'}
                      </span>
                      <span
                        className={`break-all ${isActive ? 'text-on-primary-container' : 'text-on-surface-secondary'}`}
                      >
                        {entry.rightValue !== undefined ? `Right: ${entry.rightValue}` : 'Right: —'}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
