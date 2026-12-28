import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { readAuto } from '../../workspace/auto-preference';
import { flushSync } from 'react-dom';
import textDiffTool from '../../registry/tools/text-diff';
import {
  engine,
  type DiffGranularity,
  type SideBySideRow,
  type TextDiffData,
} from '../../engines/text-diff';
import { markWords } from '../../engines/text-diff/lines';
import type { Engine } from '../../workspace/contracts';
import { buttonClass } from '../../components/ui/variants';
import { checkFileSize, decodeUtf8 } from '../../workspace/files';
import { formatBytes, formatDuration } from '../../workspace/format';
import { shownText, type TextPart } from '../../workspace/mark-change';
import { PROVISIONAL_LIMITS, type WorkspaceLimits } from '../../workspace/limits';
import { recallOptions, rememberOptions } from '../../workspace/remembered-options';
import { createRunner, fromWebWorker } from '../../workspace/runner';
import { utf8ByteLength } from '../../workspace/utf8';
import { CompareEditors } from './CompareEditors';
import type { EditorHandle } from './CodeEditor';
import { DiffFilters, DiffHeads, DiffSteps, ViewSwitch, type DiffTone } from './DiffControls';
import { DiffRows, MARK_CLASS, visibleRows, type DiffRowsHandle } from './DiffRows';
import { useArrowSteps, useDarkMode, useHandover, useMediaQuery, useRevealResult } from './hooks';
import { Icon } from './Icon';
import { BarSelect } from './OptionsBar';
import {
  Announcer,
  focusMainAction,
  Message,
  ResetButton,
  StaleBadge,
  StatusRegion,
  ToolbarButton,
  WorkspaceFooter,
} from './parts';

const AUTO_KEY = 'cdt:ws:text-diff';

const REMEMBERED = [
  {
    id: 'granularity',
    type: 'select',
    default: 'line',
    choices: [{ value: 'line' }, { value: 'word' }, { value: 'char' }],
  },
  { id: 'ignoreWhitespace', type: 'checkbox', default: false },
  { id: 'ignoreCase', type: 'checkbox', default: false },
] as const;

const SAMPLE_LEFT = `Packing list, weekend in Porto

2 shirts
1 pair of walking shoes
phone charger
raincoat
Train leaves at 9:10 from platform 4.`;

const SAMPLE_RIGHT = `Packing list, weekend in Porto

3 shirts
1 pair of walking shoes
phone charger
sunscreen
raincoat
Train leaves at 9:40 from platform 2.`;

const TONES = { equal: 'same', removed: 'removed', added: 'added', changed: 'value' } as const;
const NAMES = { equal: '', removed: 'Removed', added: 'Added', changed: 'Changed' } as const;
const NO_ROWS: SideBySideRow[] = [];

/**
 * Plain-text Myers diff island (`template: 'compare'`, ADR-068). As in JSON Diff, the marked texts
 * take the place of the editors. Line mode shows rows; word and character mode show one text.
 */
export function TextDiff({ name }: { name: string; sample: string; slug: string }) {
  const limits: WorkspaceLimits = { ...PROVISIONAL_LIMITS, ...textDiffTool.limits };
  const [session, setSession] = useState(0);
  const dark = useDarkMode();
  const leftRef = useRef<EditorHandle>(null);
  const rightRef = useRef<EditorHandle>(null);
  const leftFileRef = useRef<HTMLInputElement>(null);
  const rightFileRef = useRef<HTMLInputElement>(null);

  const [first] = useState(() => recallOptions(textDiffTool.id, REMEMBERED));
  const [granularity, setGranularity] = useState(first['granularity'] as DiffGranularity);
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(first['ignoreWhitespace'] === true);
  const [ignoreCase, setIgnoreCase] = useState(first['ignoreCase'] === true);
  useEffect(
    () =>
      rememberOptions(textDiffTool.id, REMEMBERED, { granularity, ignoreWhitespace, ignoreCase }),
    [granularity, ignoreWhitespace, ignoreCase],
  );
  const [showUnchanged, setShowUnchanged] = useState(true);
  const [wrap, setWrap] = useState(true);
  const [view, setView] = useState<'split' | 'unified'>('split');
  const [auto, setAuto] = useState(() => readAuto(AUTO_KEY, false));

  const [status, setStatus] = useState<
    'empty' | 'dirty' | 'processing' | 'success' | 'invalid' | 'cancelled' | 'failed'
  >('empty');
  const [diffData, setDiffData] = useState<TextDiffData | null>(null);
  const [unifiedOutput, setUnifiedOutput] = useState('');
  const [warningMsg, setWarningMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [durationMs, setDurationMs] = useState<number | null>(null);
  /** Position in `sideRows`, or -1. */
  const [activeDiffIdx, setActiveDiffIdx] = useState(-1);
  const [editing, setEditing] = useState(true);
  const [hidden, setHidden] = useState<ReadonlySet<DiffTone>>(new Set());
  const [copyNote, setCopyNote] = useState<string | null>(null);

  /** Compare as you type is on, but the inputs are too large to compare on every pause in typing. */
  const [autoPaused, setAutoPaused] = useState(false);
  /** The tool whose result is in the left editor. */
  const [loadedFrom, setLoadedFrom] = useState<string>();
  const runIdRef = useRef(0);
  const resultsRef = useRef<HTMLDivElement>(null);
  /** The next result was asked for with the button. */
  const reveal = useRef(false);
  const timerRef = useRef<number | undefined>(undefined);
  const rowsRef = useRef<DiffRowsHandle>(null);
  const inlineRef = useRef<HTMLDivElement>(null);
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const split = isDesktop && view === 'split';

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

  function clearResult() {
    setDiffData(null);
    setUnifiedOutput('');
    setEditing(true);
  }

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
      clearResult();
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
          clearResult();
          setErrorMsg(res.diagnostics[0]?.message ?? 'Unable to compare inputs.');
          return;
        }
        const data = res.data as TextDiffData;
        setDiffData(data);
        setUnifiedOutput(res.output ?? '');
        setWarningMsg(res.diagnostics.find((d) => d.severity !== 'error')?.message ?? null);
        setDurationMs(outcome.durationMs);
        setActiveDiffIdx(
          data.sideRows.findIndex((r) => {
            const tone = TONES[r.kind];
            return tone !== 'same' && !hidden.has(tone);
          }),
        );
        setStatus('success');
        setEditing(false);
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

  useHandover({
    getTexts: () => [leftRef.current?.getText() ?? '', rightRef.current?.getText() ?? ''],
    receive: ({ texts, from }) => {
      if (texts[0]) leftRef.current?.setText(texts[0]);
      if (texts[1]) rightRef.current?.setText(texts[1]);
      setLoadedFrom(from);
    },
    run: () => {
      if (leftRef.current?.getText() && rightRef.current?.getText()) runCompare();
      else rightRef.current?.focus();
    },
  });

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

  const rows = diffData?.sideRows ?? NO_ROWS;
  const byLine = diffData?.granularity === 'line';
  const shownTone = useCallback(
    (row: SideBySideRow | undefined) => {
      const tone = TONES[row?.kind ?? 'equal'];
      // The filters belong to the rows of line mode.
      return tone !== 'same' && byLine && hidden.has(tone) ? 'same' : tone;
    },
    [byLine, hidden],
  );
  /** Positions in `rows` of the differences that the filters let through. */
  const marked = useMemo(
    () => rows.flatMap((row, i) => (shownTone(row) === 'same' ? [] : [i])),
    [rows, shownTone],
  );
  const rowItems = useMemo(
    () =>
      showUnchanged
        ? rows.map((_, i) => i)
        : visibleRows(rows.length, (i) => shownTone(rows[i]) === 'same'),
    [rows, showUnchanged, shownTone],
  );
  const rowView = useCallback(
    (i: number) => {
      const row = rows[i];
      const tone = shownTone(row);
      const whole = (text: string): TextPart[] => [{ text: shownText(text), mark: false }];
      const parts =
        row && tone === 'value'
          ? markWords(row.leftText, row.rightText, { ignoreWhitespace, ignoreCase })
          : { left: whole(row?.leftText ?? ''), right: whole(row?.rightText ?? '') };
      const cell = (line: number | undefined, shown: TextPart[]) =>
        line === undefined
          ? null
          : {
              line,
              content: shown.map((p, n) =>
                p.mark ? (
                  <mark key={n} className={MARK_CLASS.value}>
                    {p.text}
                  </mark>
                ) : (
                  p.text
                ),
              ),
            };
      return {
        tone,
        name: NAMES[row?.kind ?? 'equal'],
        left: cell(row?.leftLine, parts.left),
        right: cell(row?.rightLine, parts.right),
      };
    },
    [rows, shownTone, ignoreWhitespace, ignoreCase],
  );

  useRevealResult(resultsRef, reveal, status === 'success');
  useArrowSteps(resultsRef, marked.length, stepDiff);

  // The results below stay visible after an edit, so they must say when they are out of date.
  const stale = diffData !== null && status !== 'success';
  const announcement = stale
    ? 'Comparison is out of date'
    : diffData
      ? `Added: ${diffData.summary.added}. Removed: ${diffData.summary.removed}. Changed: ${diffData.summary.changed}. Unchanged: ${diffData.summary.unchanged}.`
      : '';
  const differences = diffData
    ? diffData.summary.added + diffData.summary.removed + diffData.summary.changed
    : 0;
  const exportReason = stale ? 'diff is out of date' : 'no diff output';

  function stepDiff(delta: -1 | 1) {
    const at = marked.indexOf(activeDiffIdx);
    const next = marked[at < 0 ? 0 : (at + delta + marked.length) % marked.length];
    if (next === undefined) return;
    setActiveDiffIdx(next);
    if (byLine) rowsRef.current?.scrollToRow(next);
    else
      inlineRef.current?.querySelector(`[data-op="${next}"]`)?.scrollIntoView({ block: 'nearest' });
  }

  function toggleTone(tone: DiffTone) {
    const next = new Set(hidden);
    if (!next.delete(tone)) next.add(tone);
    setHidden(next);
    const visible = (row: SideBySideRow | undefined) => {
      const own = TONES[row?.kind ?? 'equal'];
      return own !== 'same' && !next.has(own);
    };
    if (!visible(rows[activeDiffIdx])) setActiveDiffIdx(rows.findIndex(visible));
  }

  function edit(side: 'left' | 'right') {
    // Shows the editor at once, so that it has the focus before the next key press.
    flushSync(() => setEditing(true));
    (side === 'left' ? leftRef : rightRef).current?.focus();
  }

  const showEditors = editing || auto || !diffData;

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
          className="cdt-compare-bar flex flex-wrap items-center gap-sm rounded-md border border-border bg-surface-secondary p-sm"
        >
          <button
            type="button"
            className={buttonClass('primary', 'md')}
            title="Ctrl or ⌘ + Enter"
            onClick={() => {
              if (status === 'processing') return;
              reveal.current = true;
              runCompare();
            }}
            aria-disabled={status === 'processing' ? 'true' : undefined}
            data-action="process"
          >
            <Icon name="difference" size={18} />
            {status === 'processing' ? 'Comparing…' : 'Compare text'}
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
            label="Compare by"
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
            <span>Compare as you type</span>
          </label>

          <button
            type="button"
            className={`${buttonClass('secondary', 'sm')} ml-auto`}
            data-accent
            onClick={() => {
              leftRef.current?.setText(SAMPLE_LEFT);
              rightRef.current?.setText(SAMPLE_RIGHT);
            }}
          >
            Sample
          </button>

          <ResetButton
            onClick={() => {
              runner.cancel();
              clearResult();
              setWarningMsg(null);
              setErrorMsg(null);
              setCopyNote(null);
              setAutoPaused(false);
              setStatus('empty');
              setSession((s) => s + 1);
              focusMainAction();
            }}
          />
        </div>

        {errorMsg && <Message tone="error" role="alert" title={errorMsg} />}
        <StatusRegion>
          {loadedFrom && editing && (
            <Message tone="info" title={`The result of ${loadedFrom} is on the left`}>
              Add the text to compare on the right.
            </Message>
          )}
          {autoPaused && (
            <Message tone="warning" title="Compare as you type is paused for these large inputs">
              Press “Compare text” to compare them (Compare as you type pauses above{' '}
              {formatBytes(limits.softBytes)} for both together).
            </Message>
          )}
          {!errorMsg && warningMsg && <Message tone="warning" title={warningMsg} />}
        </StatusRegion>
        <Announcer message={announcement} />

        <CompareEditors
          hidden={!showEditors}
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
            className="flex flex-col overflow-hidden rounded-md border border-border bg-surface-secondary"
            data-diff-results
            ref={resultsRef}
          >
            <div className="flex flex-wrap items-center gap-sm border-b border-border p-sm">
              {stale && <StaleBadge />}
              <strong className="text-headline-md text-on-surface">
                {differences.toLocaleString('en-US')}{' '}
                {differences === 1 ? 'difference' : 'differences'}
              </strong>
              {byLine ? (
                <DiffFilters
                  filters={[
                    { tone: 'removed', count: diffData.summary.removed, label: 'removed' },
                    { tone: 'added', count: diffData.summary.added, label: 'added' },
                    { tone: 'value', count: diffData.summary.changed, label: 'changed' },
                  ]}
                  hidden={hidden}
                  onToggle={toggleTone}
                />
              ) : (
                <span className="text-body-sm text-on-surface-secondary">
                  {diffData.summary.removed.toLocaleString('en-US')} removed ·{' '}
                  {diffData.summary.added.toLocaleString('en-US')} added
                </span>
              )}
              <div className="ml-auto flex flex-wrap items-center gap-sm">
                {byLine && isDesktop && (
                  <ViewSwitch
                    value={view}
                    views={[
                      { value: 'split', label: 'Side by side' },
                      { value: 'unified', label: 'Unified' },
                    ]}
                    onChange={setView}
                  />
                )}
                <DiffSteps
                  position={marked.indexOf(activeDiffIdx) + 1}
                  total={marked.length}
                  onStep={stepDiff}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-md gap-y-xs border-b border-border px-sm py-xs">
              {byLine && (
                <label className="inline-flex min-h-control items-center gap-xs text-label-md">
                  <input
                    type="checkbox"
                    className="cdt-switch"
                    checked={showUnchanged}
                    onChange={(e) => setShowUnchanged(e.target.checked)}
                  />
                  <span>Show unchanged</span>
                </label>
              )}
              <span className="text-body-sm text-on-surface-secondary">
                {diffData.summary.unchanged.toLocaleString('en-US')} unchanged{' '}
                {byLine ? 'lines' : 'parts'}
                {durationMs !== null ? ` · ${formatDuration(durationMs)}` : ''}
              </span>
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
                {!showEditors && (
                  <button
                    type="button"
                    className={`${buttonClass('secondary', 'sm')} ${byLine && split ? 'lg:hidden' : ''}`}
                    onClick={() => edit('left')}
                  >
                    Edit texts
                  </button>
                )}
              </div>
              <p role="status" className={copyNote ? 'text-label-md text-primary' : 'sr-only'}>
                {copyNote}
              </p>
            </div>

            {byLine ? (
              <>
                {split && (
                  <DiffHeads
                    left="Original text"
                    right="Modified text"
                    onEdit={showEditors ? undefined : edit}
                    noun="text"
                  />
                )}
                <DiffRows
                  ref={rowsRef}
                  label={split ? 'Side-by-side comparison' : 'Inline comparison'}
                  items={rowItems}
                  rowView={rowView}
                  split={split}
                  activeRow={activeDiffIdx}
                  stale={stale}
                />
              </>
            ) : (
              /* Word and character mode: one text, rendered strictly as escaped text spans */
              <div
                ref={inlineRef}
                role="region"
                aria-label="Inline text diff"
                // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
                tabIndex={0} // scrollable, so it needs keyboard access
                className={`max-h-[max(24rem,70dvh)] overflow-y-auto bg-editor p-md font-mono text-mono-md whitespace-pre-wrap [overflow-wrap:anywhere] text-on-editor ${stale ? 'grayscale' : ''}`}
                data-diff-view={diffData.granularity}
              >
                {diffData.ops.map((op, idx) => {
                  if (op.kind === 'equal') return <span key={idx}>{op.value}</span>;
                  const Tag = op.kind === 'delete' ? 'del' : 'ins';
                  const active = idx === activeDiffIdx;
                  return (
                    <Tag
                      key={idx}
                      data-op={idx}
                      data-active-diff={active ? 'true' : undefined}
                      className={`rounded-xs px-0.5 ${
                        op.kind === 'delete'
                          ? 'bg-error-container text-on-error-container line-through'
                          : 'bg-success-container text-on-success-container underline'
                      } ${active ? 'outline-2 outline-primary' : ''}`}
                    >
                      {op.value}
                    </Tag>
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
