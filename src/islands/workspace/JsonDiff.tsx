import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { readAuto } from '../../workspace/auto-preference';
import { flushSync } from 'react-dom';
import diffTool from '../../registry/tools/json-diff';
import {
  engine,
  reportText,
  ROW_KINDS,
  type DiffEntry,
  type DiffRow,
  type DiffSummary,
} from '../../engines/json-diff';
import type { Diagnostic, Engine } from '../../workspace/contracts';
import { formatBytes, formatDuration } from '../../workspace/format';
import { createRunner, fromWebWorker } from '../../workspace/runner';
import { badgeTones, buttonClass } from '../../components/ui/variants';
import { checkFileSize, decodeUtf8 } from '../../workspace/files';
import { PROVISIONAL_LIMITS, type WorkspaceLimits } from '../../workspace/limits';
import { recallOptions, rememberOptions } from '../../workspace/remembered-options';
import { utf8ByteLength } from '../../workspace/utf8';
import { CompareEditors } from './CompareEditors';
import { type EditorHandle } from './CodeEditor';
import { DiffFilters, DiffHeads, DiffSteps, ViewSwitch, type DiffTone } from './DiffControls';
import { DiffRows, visibleRows, type DiffRowsHandle } from './DiffRows';
import { useArrowSteps, useDarkMode, useHandover, useMediaQuery, useRevealResult } from './hooks';
import { Icon } from './Icon';
import { jsonRowView, numberLines } from './JsonDiffRows';
import {
  OptionsBar,
  Select,
  SettingsSheet,
  type OptionField,
  type OptionValue,
} from './OptionsBar';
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

const BADGE_LABEL: Record<DiffTone | 'same', { text: string; cls: string }> = {
  added: { text: '+ Added', cls: badgeTones.success },
  removed: { text: '− Removed', cls: badgeTones.error },
  type: { text: 'T Type', cls: badgeTones.info },
  value: { text: '~ Changed', cls: badgeTones.warning },
  same: { text: '= Same', cls: badgeTones.neutral },
};

function toneOf(entry: DiffEntry): DiffTone | 'same' {
  if (entry.kind === 'unchanged') return 'same';
  if (entry.kind === 'changed') return entry.note ? 'type' : 'value';
  return entry.kind;
}

const OPTIONS: OptionField[] = [
  {
    id: 'numericMode',
    label: 'Numbers',
    type: 'select',
    default: 'exact-text',
    choices: [
      { value: 'exact-text', label: 'Exact text (1.0 ≠ 1)' },
      { value: 'numeric-value', label: 'Numeric value (1.0 == 1)' },
    ],
  },
  {
    id: 'listMode',
    label: 'Lists',
    hint: 'How the items of two lists are matched: first with first, by a shared field such as id, or as equal items in any order.',
    type: 'select',
    default: 'position',
    choices: [
      { value: 'position', label: 'By position' },
      { value: 'field', label: 'By a field' },
      { value: 'any-order', label: 'In any order' },
    ],
  },
  {
    id: 'listField',
    label: 'Match field',
    type: 'text',
    default: 'id',
    placeholder: 'id',
    short: true,
  },
  {
    id: 'ignored',
    label: 'Ignore fields',
    hint: 'Names or paths, separated by commas. A name counts everywhere. In a path, [*] stands for every list item.',
    type: 'text',
    default: '',
    placeholder: 'updatedAt, $.users[*].token',
  },
  { id: 'ignoreKeyOrder', label: 'Ignore key order', type: 'checkbox', default: true },
];
const DEFAULTS = Object.fromEntries(OPTIONS.map((o) => [o.id, o.default]));

type View = 'inline' | 'list';
const NO_ROWS: DiffRow[] = [];

/** Entries of the list drawn at once. */
const LIST_STEP = 200;

/**
 * Structural JSON Diff island (`template: 'compare'`, ADR-068). After a comparison the formatted
 * documents with their differences take the place of the two editors, which stay mounted and keep
 * their text and undo history. With auto-compare on, both stay visible.
 */
export function JsonDiff({ name }: { name: string; sample: string; slug: string }) {
  const limits: WorkspaceLimits = { ...PROVISIONAL_LIMITS, ...diffTool.limits };
  const [session, setSession] = useState(0);
  const dark = useDarkMode();
  const leftRef = useRef<EditorHandle>(null);
  const rightRef = useRef<EditorHandle>(null);
  const leftFileRef = useRef<HTMLInputElement>(null);
  const rightFileRef = useRef<HTMLInputElement>(null);

  const [options, setOptions] = useState<Record<string, OptionValue>>(() =>
    recallOptions(diffTool.id, OPTIONS),
  );
  const [exportAs, setExportAs] = useState<'report' | 'patch'>('report');
  const [patch, setPatch] = useState<{ text: string } | { problem: string } | null>(null);
  const [exportNote, setExportNote] = useState<string | null>(null);
  const [view, setView] = useState<View>('inline');
  const [editing, setEditing] = useState(true);
  const [hidden, setHidden] = useState<ReadonlySet<DiffTone>>(new Set());
  /** Equal lines are context in the documents, but noise in the list. */
  const [showUnchanged, setShowUnchanged] = useState({ inline: true, list: false });
  const [listCap, setListCap] = useState(LIST_STEP);
  const [wrap, setWrap] = useState(true);
  const [auto, setAuto] = useState(() => readAuto(AUTO_KEY, false));

  const [status, setStatus] = useState<
    'empty' | 'dirty' | 'processing' | 'success' | 'invalid' | 'cancelled' | 'failed'
  >('empty');
  const [entries, setEntries] = useState<DiffEntry[]>([]);
  const [rows, setRows] = useState<DiffRow[]>(NO_ROWS);
  const [summary, setSummary] = useState<DiffSummary | null>(null);
  const [diagnostics, setDiagnostics] = useState<Diagnostic[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [durationMs, setDurationMs] = useState<number | null>(null);
  const [activeDiffIdx, setActiveDiffIdx] = useState<number>(-1);
  /** Compare as you type is on, but the inputs are too large to compare on every pause in typing. */
  const [autoPaused, setAutoPaused] = useState(false);
  /** The tool whose result is in the left editor. */
  const [loadedFrom, setLoadedFrom] = useState<string>();
  const runIdRef = useRef(0);
  const resultsRef = useRef<HTMLDivElement>(null);
  /** The next result was asked for with the button. */
  const reveal = useRef(false);
  const timerRef = useRef<number | undefined>(undefined);
  /** What the result on the page was made from. */
  const comparedRef = useRef<{ payload: string; options: Record<string, OptionValue> } | null>(
    null,
  );
  const rowsRef = useRef<DiffRowsHandle>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const isPhone = useMediaQuery('(max-width: 639px)');
  /** A phone shows one of the two texts at a time. */
  const [side, setSide] = useState<'left' | 'right'>('left');
  const [filled, setFilled] = useState({ left: false, right: false });
  const isDesktop = useMediaQuery('(min-width: 1024px)');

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

  /** Returns which side has text, and moves on to the empty side after a text arrives at once. */
  function noteTexts(arrivedAtOnce: boolean) {
    const now = {
      left: Boolean(leftRef.current?.getText().trim()),
      right: Boolean(rightRef.current?.getText().trim()),
    };
    setFilled((before) => (before.left === now.left && before.right === now.right ? before : now));
    if (arrivedAtOnce && now.left && !filled.left && !now.right) setSide('right');
  }

  function clearResult() {
    setEntries([]);
    setRows(NO_ROWS);
    setSummary(null);
    setPatch(null);
    setEditing(true);
  }

  /** Made on request only, because it takes a second pass over both documents. */
  function makePatch() {
    const compared = comparedRef.current;
    if (!compared) return;
    const myRun = runIdRef.current;
    void runner
      .run(
        compared.payload,
        { ...compared.options, format: 'json-patch' },
        { inputBytes: compared.payload.length, onProgress: () => undefined },
      )
      .promise.then((outcome) => {
        if (myRun !== runIdRef.current || outcome.kind === 'cancelled') return;
        if (outcome.kind === 'failed') return setPatch({ problem: outcome.message });
        const res = outcome.result;
        setPatch(
          res.ok
            ? { text: res.output ?? '' }
            : { problem: res.diagnostics[0]?.message ?? 'JSON Patch is not available.' },
        );
      });
  }

  function runCompare(used: Record<string, OptionValue> = options, keepEditors = false) {
    window.clearTimeout(timerRef.current);
    setAutoPaused(false);
    const leftText = leftRef.current?.getText() ?? '';
    const rightText = rightRef.current?.getText() ?? '';
    if (!leftText.trim() && !rightText.trim()) {
      setStatus('empty');
      clearResult();
      setDiagnostics([]);
      setErrorMsg(null);
      return;
    }
    if (!leftText.trim() || !rightText.trim()) {
      setStatus('invalid');
      clearResult();
      setDiagnostics([]);
      setErrorMsg('Provide JSON in both Left and Right editors before comparing.');
      setSide(leftText.trim() ? 'right' : 'left');
      return;
    }
    const totalBytes = utf8ByteLength(leftText) + utf8ByteLength(rightText);
    if (totalBytes > limits.hardBytes) {
      setStatus('failed');
      setErrorMsg(
        `The two texts are ${formatBytes(totalBytes)} together. This tool takes up to ${formatBytes(limits.hardBytes)}.`,
      );
      return;
    }

    const myRun = ++runIdRef.current;
    setStatus('processing');
    setErrorMsg(null);
    setPatch(null);
    setExportNote(null);
    const payload = JSON.stringify({ left: leftText, right: rightText });

    void runner
      .run(
        payload,
        { ...used, format: 'json-diff' },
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
          setSide(res.diagnostics[0]?.message.startsWith('Right') ? 'right' : 'left');
          setStatus('invalid');
          clearResult();
          setErrorMsg(res.diagnostics[0]?.message ?? 'Invalid JSON input.');
          return;
        }
        const data = JSON.parse(res.output) as {
          entries: DiffEntry[];
          rows: DiffRow[];
          summary: DiffSummary;
        };
        setEntries(data.entries);
        setRows(data.rows);
        setSummary(data.summary);
        setDurationMs(outcome.durationMs);
        setListCap(LIST_STEP);
        setActiveDiffIdx(
          data.entries.findIndex((e) => {
            const tone = toneOf(e);
            return tone !== 'same' && !hidden.has(tone);
          }),
        );
        setStatus('success');
        if (!keepEditors) setEditing(false);
        comparedRef.current = { payload, options: used };
        if (exportAs === 'patch') makePatch();
      });
  }

  function scheduleIfAuto(loaded: boolean) {
    window.clearTimeout(timerRef.current);
    setStatus('dirty');
    if (!auto) return;
    timerRef.current = window.setTimeout(() => {
      const bytes =
        utf8ByteLength(leftRef.current?.getText() ?? '') +
        utf8ByteLength(rightRef.current?.getText() ?? '');
      if (!loaded && bytes > limits.softBytes) setAutoPaused(true);
      else runCompare();
    }, limits.debounceMs);
  }

  function changeOption(id: string, value: OptionValue, isTyping = false) {
    const next = { ...options, [id]: value };
    setOptions(next);
    rememberOptions(diffTool.id, OPTIONS, next);
    if (summary === null || (status !== 'success' && status !== 'processing')) return;
    window.clearTimeout(timerRef.current);
    if (isTyping || typeof DEFAULTS[id] === 'string')
      timerRef.current = window.setTimeout(
        () => runCompare(next, isPhone),
        isTyping ? limits.debounceMs : 0,
      );
    // On a phone the open settings sheet must not give way to the result.
    else runCompare(next, isPhone);
  }

  function swapSides() {
    const left = leftRef.current?.getText() ?? '';
    const right = rightRef.current?.getText() ?? '';
    const compared = status === 'success';
    leftRef.current?.setText(right);
    rightRef.current?.setText(left);
    if (compared) runCompare();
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

  /** Positions in `entries` of the differences that the filters let through. */
  const marked = useMemo(
    () =>
      entries.flatMap((e, i) => {
        const tone = toneOf(e);
        return tone !== 'same' && !hidden.has(tone) ? [i] : [];
      }),
    [entries, hidden],
  );
  const listed = useMemo(
    () =>
      showUnchanged.list
        ? entries.flatMap((e, i) => {
            const tone = toneOf(e);
            return tone === 'same' || !hidden.has(tone) ? [i] : [];
          })
        : marked,
    [entries, marked, hidden, showUnchanged.list],
  );

  const lineNumbers = useMemo(() => numberLines(rows), [rows]);
  const rowOfEntry = useMemo(() => {
    const first = new Map<number, number>();
    rows.forEach((row, i) => {
      if (row[6] >= 0 && !first.has(row[6])) first.set(row[6], i);
    });
    return first;
  }, [rows]);
  const rowView = useCallback(
    (i: number) =>
      jsonRowView(
        rows[i] ?? [0, 0, '', null, null, 0, -1],
        { left: lineNumbers.left[i] ?? 0, right: lineNumbers.right[i] ?? 0 },
        hidden,
      ),
    [rows, lineNumbers, hidden],
  );
  const rowItems = useMemo(() => {
    if (showUnchanged.inline) return rows.map((_, i) => i);
    return visibleRows(rows.length, (i) => {
      const tone = ROW_KINDS[rows[i]?.[0] ?? 0] ?? 'same';
      return tone === 'same' || tone === 'ignored' || hidden.has(tone);
    });
  }, [rows, hidden, showUnchanged.inline]);

  useRevealResult(resultsRef, reveal, status === 'success');
  useArrowSteps(resultsRef, marked.length, stepDiff);

  // The results below stay visible after an edit, so they must say when they are out of date.
  const stale = summary !== null && status !== 'success';
  const announcement = stale
    ? 'Comparison is out of date'
    : summary
      ? `${summary.removed} only in left. ${summary.added} only in right. ${summary.typeChanged} changed type. ${summary.changed - summary.typeChanged} changed value. ${summary.unchanged} unchanged. ${diagnostics.find((d) => d.severity !== 'error')?.message ?? ''}`
      : '';

  const exportText =
    exportAs === 'patch'
      ? patch && 'text' in patch
        ? patch.text
        : null
      : summary &&
        reportText(
          marked.flatMap((i) => entries[i] ?? []),
          summary,
        );
  const exportReason = stale
    ? 'comparison is out of date'
    : patch && 'problem' in patch
      ? patch.problem
      : 'not ready yet';

  async function copyExport() {
    if (exportText === null) return;
    try {
      await navigator.clipboard.writeText(exportText);
      setExportNote(exportAs === 'patch' ? 'Copied JSON Patch' : 'Copied report');
    } catch {
      setExportNote('Copying is not available here. Use Download.');
    }
  }

  function downloadExport() {
    if (exportText === null) return;
    const [name, type] =
      exportAs === 'patch'
        ? ['changes.patch.json', 'application/json-patch+json']
        : ['json-differences.txt', 'text/plain;charset=utf-8'];
    const url = URL.createObjectURL(new Blob([exportText + '\n'], { type }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function showEntry(index: number) {
    setActiveDiffIdx(index);
    if (view === 'inline') {
      const row = rowOfEntry.get(index);
      if (row !== undefined) rowsRef.current?.scrollToRow(row);
      return;
    }
    const at = listed.indexOf(index);
    if (at >= listCap) setListCap(at + LIST_STEP);
    window.requestAnimationFrame(() =>
      listRef.current
        ?.querySelector(`[data-entry="${index}"]`)
        ?.scrollIntoView({ block: 'nearest' }),
    );
  }

  function stepDiff(delta: -1 | 1) {
    const at = marked.indexOf(activeDiffIdx);
    const next = marked[at < 0 ? 0 : (at + delta + marked.length) % marked.length];
    if (next !== undefined) showEntry(next);
  }

  /** Opens the line of a list entry in the documents. */
  function openInDocuments(index: number) {
    setActiveDiffIdx(index);
    if (stale) return;
    setView('inline');
    const row = rowOfEntry.get(index);
    if (row === undefined) return;
    // The rows are drawn first.
    window.requestAnimationFrame(() => rowsRef.current?.scrollToRow(row));
  }

  function toggleTone(tone: DiffTone) {
    const next = new Set(hidden);
    if (!next.delete(tone)) next.add(tone);
    setHidden(next);
    const active = entries[activeDiffIdx];
    if (active && !next.has(toneOf(active) as DiffTone)) return;
    setActiveDiffIdx(
      entries.findIndex((e) => e.kind !== 'unchanged' && !next.has(toneOf(e) as DiffTone)),
    );
  }

  function edit(which: 'left' | 'right') {
    // Shows the editor at once, so that it has the focus before the next key press.
    flushSync(() => {
      setEditing(true);
      setSide(which);
    });
    (which === 'left' ? leftRef : rightRef).current?.focus();
  }

  const autoToggle = (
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
            /* ignore storage restrictions */
          }
        }}
      />
      <span>Compare as you type</span>
    </label>
  );
  const optionProps = {
    options: OPTIONS.filter((o) => o.id !== 'listField' || options['listMode'] === 'field'),
    values: options,
    onChange: changeOption,
  };
  const reordered = [
    ...(options['ignoreKeyOrder'] === true ? ['key order'] : []),
    ...(options['listMode'] === 'position' ? [] : ['list order']),
  ];
  const showEditors = editing || auto || !summary;
  /** On a phone the differences take the place of everything but the Compare button. */
  const resultOnly = isPhone && !showEditors;
  const firstError = errorMsg ? diagnostics.find((d) => d.severity === 'error') : undefined;
  const errorSide = firstError?.message.startsWith('Right') ? 'right' : 'left';
  const warnings = diagnostics.filter((d) => d.severity !== 'error');
  const differences = summary ? summary.added + summary.removed + summary.changed : 0;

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
          className="cdt-compare-bar cdt-compare-three flex flex-wrap items-center gap-sm rounded-md border border-border bg-surface-secondary p-sm"
        >
          <button
            type="button"
            className={`${buttonClass('primary', 'md')} ${isPhone && !(filled.left && filled.right) ? 'opacity-60' : ''}`}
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
            {status === 'processing' ? 'Comparing…' : 'Compare JSON'}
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
          {!isPhone && autoToggle}
          <button
            type="button"
            className={`${buttonClass('secondary', 'sm')} ml-auto ${resultOnly ? 'max-sm:hidden' : ''}`}
            onClick={swapSides}
          >
            <Icon name="swap_horiz" size={16} className="max-sm:hidden" />
            Swap sides
          </button>
          <button
            type="button"
            className={`${buttonClass('neutral', 'sm')} ${resultOnly ? 'max-sm:hidden' : ''}`}
            data-accent
            onClick={() => {
              leftRef.current?.setText(SAMPLE_LEFT);
              rightRef.current?.setText(SAMPLE_RIGHT);
            }}
          >
            Sample
          </button>
          <ResetButton
            className={resultOnly ? 'max-sm:hidden' : undefined}
            onClick={() => {
              runner.cancel();
              clearResult();
              setDiagnostics([]);
              setErrorMsg(null);
              setStatus('empty');
              setAutoPaused(false);
              setSide('left');
              setFilled({ left: false, right: false });
              setSession((s) => s + 1);
              focusMainAction();
            }}
          />
        </div>

        {isPhone ? (
          <div className={resultOnly ? 'max-sm:hidden' : undefined}>
            <SettingsSheet
              {...optionProps}
              onReset={() => {
                setOptions(DEFAULTS);
                rememberOptions(diffTool.id, OPTIONS, DEFAULTS);
                if (status === 'success') runCompare(DEFAULTS, true);
              }}
            >
              <div className="flex justify-between border-b border-border px-md py-sm">
                {autoToggle}
              </div>
            </SettingsSheet>
          </div>
        ) : (
          <OptionsBar {...optionProps} />
        )}

        <Announcer message={announcement} />
        <StatusRegion>
          {loadedFrom && editing && (
            <Message tone="info" title={`The result of ${loadedFrom} is on the left`}>
              Add the JSON to compare on the right.
            </Message>
          )}
          {autoPaused && (
            <Message tone="info" title="Select “Compare JSON” to update the result">
              Large texts are not compared while you type.
            </Message>
          )}
        </StatusRegion>

        {errorMsg && (
          <Message
            tone="error"
            role="alert"
            title={
              firstError
                ? `Error in the ${errorSide} JSON at line ${firstError.line}, column ${firstError.column}`
                : errorMsg
            }
            actions={
              firstError && (
                <button
                  type="button"
                  className={buttonClass('secondary', 'sm')}
                  onClick={() =>
                    (errorSide === 'left' ? leftRef : rightRef).current?.jumpTo(firstError.offset)
                  }
                >
                  Jump to line {firstError.line}
                </button>
              )
            }
          >
            {firstError && firstError.message.replace(/^(Left|Right) JSON: /, '')}
          </Message>
        )}
        {!errorMsg && warnings.length > 0 && (
          <Message tone="warning" title={warnings[0]?.message ?? ''}>
            {warnings
              .slice(1)
              .map((w) => w.message)
              .join(' ')}
          </Message>
        )}
        {isPhone && showEditors && (
          <div role="group" aria-label="Text shown" className="cdt-side-tabs">
            {(['left', 'right'] as const).map((which, i) => (
              <button
                key={which}
                type="button"
                aria-pressed={side === which}
                onClick={() => setSide(which)}
              >
                <span aria-hidden="true" data-done={filled[which] || undefined}>
                  {filled[which] ? '✓' : i + 1}
                </span>
                {which === 'left' ? 'Original' : 'Changed'}
                <span className="sr-only">{filled[which] ? ', added' : ', empty'}</span>
              </button>
            ))}
          </div>
        )}
        {isPhone && showEditors && side === 'right' && filled.left && !filled.right && (
          <p className="bg-primary-container px-md py-sm text-label-lg text-on-primary-container">
            Now add the changed version.
          </p>
        )}
        <CompareEditors
          hidden={!showEditors}
          leftRef={leftRef}
          rightRef={rightRef}
          leftFileRef={leftFileRef}
          rightFileRef={rightFileRef}
          leftLabel="Left JSON (Original)"
          rightLabel="Right JSON (Modified)"
          leftUploadAriaLabel="Upload left JSON file"
          rightUploadAriaLabel="Upload right JSON file"
          leftPlaceholder="Paste original JSON…"
          rightPlaceholder="Paste modified JSON…"
          accept=".json,application/json,text/plain"
          language="json"
          wrap={wrap}
          dark={dark}
          highlightMaxChars={limits.highlightMaxChars}
          onToggleWrap={() => setWrap((w) => !w)}
          onUpload={(target, file) => void handleFileUpload(target, file)}
          only={isPhone ? side : undefined}
          onChange={(info) => {
            noteTexts(info.loaded);
            scheduleIfAuto(info.loaded);
          }}
          onSubmit={() => runCompare()}
          leftErrorOffset={firstError && errorSide === 'left' ? firstError.offset : undefined}
          rightErrorOffset={firstError && errorSide === 'right' ? firstError.offset : undefined}
        />

        {summary && (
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
              <DiffFilters
                filters={[
                  { tone: 'removed', count: summary.removed, label: 'only in left' },
                  { tone: 'added', count: summary.added, label: 'only in right' },
                  { tone: 'type', count: summary.typeChanged, label: 'type changed' },
                  {
                    tone: 'value',
                    count: summary.changed - summary.typeChanged,
                    label: 'value changed',
                  },
                ]}
                hidden={hidden}
                onToggle={toggleTone}
              />
              <div className="ml-auto flex flex-wrap items-center gap-sm">
                <ViewSwitch
                  value={view}
                  views={[
                    { value: 'inline', label: isDesktop ? 'Side by side' : 'Inline' },
                    { value: 'list', label: 'List' },
                  ]}
                  onChange={setView}
                />
                <DiffSteps
                  position={marked.indexOf(activeDiffIdx) + 1}
                  total={marked.length}
                  onStep={stepDiff}
                />
              </div>
            </div>

            {exportAs === 'patch' && patch && 'problem' in patch && (
              <Message tone="warning" title={patch.problem} />
            )}
            <div className="flex flex-wrap items-center gap-x-md gap-y-xs border-b border-border px-sm py-xs">
              <label className="inline-flex min-h-control items-center gap-xs text-label-md">
                <input
                  type="checkbox"
                  className="cdt-switch"
                  checked={showUnchanged[view]}
                  onChange={(e) => {
                    const { checked } = e.target;
                    setShowUnchanged((before) => ({ ...before, [view]: checked }));
                  }}
                />
                <span>Show unchanged</span>
              </label>
              <span className="text-body-sm text-on-surface-secondary">
                {summary.unchanged.toLocaleString('en-US')} unchanged
                {durationMs !== null ? ` · ${formatDuration(durationMs)}` : ''}
                {summary.ignored > 0 && ` · ${summary.ignored.toLocaleString('en-US')} ignored`}
                {view === 'inline' &&
                  reordered.length > 0 &&
                  ` · the right side is shown in the ${reordered.join(' and ')} of the left`}
              </span>
              <div className="ml-auto flex flex-wrap items-center gap-xs">
                <Select
                  aria-label="Export as"
                  value={exportAs}
                  onChange={(e) => {
                    const as = e.target.value === 'patch' ? 'patch' : 'report';
                    setExportAs(as);
                    setExportNote(null);
                    if (as === 'patch' && !patch && !stale) makePatch();
                  }}
                >
                  <option value="report">Report</option>
                  <option value="patch">JSON Patch</option>
                </Select>
                <ToolbarButton
                  icon="content_copy"
                  disabled={exportText === null || stale}
                  reason={exportReason}
                  onClick={() => void copyExport()}
                >
                  Copy
                </ToolbarButton>
                <ToolbarButton
                  icon="download"
                  disabled={exportText === null || stale}
                  reason={exportReason}
                  onClick={downloadExport}
                >
                  Download
                </ToolbarButton>
                {!showEditors && (
                  <button
                    type="button"
                    className={`${buttonClass('secondary', 'sm')} lg:hidden`}
                    onClick={() => edit('left')}
                  >
                    Edit JSON
                  </button>
                )}
              </div>
              <p role="status" className={exportNote ? 'text-label-md text-primary' : 'sr-only'}>
                {exportNote}
              </p>
            </div>

            {view === 'inline' ? (
              <>
                {isDesktop && (
                  <DiffHeads
                    left="Left JSON (Original)"
                    right="Right JSON (Modified)"
                    onEdit={showEditors ? undefined : edit}
                    noun="JSON"
                  />
                )}
                <DiffRows
                  ref={rowsRef}
                  label={isDesktop ? 'Side-by-side comparison' : 'Inline comparison'}
                  items={rowItems}
                  rowView={rowView}
                  split={isDesktop}
                  activeRow={rowOfEntry.get(activeDiffIdx) ?? -1}
                  stale={stale}
                />
              </>
            ) : listed.length === 0 ? (
              <p className="p-md text-body-md text-on-surface-secondary">
                {differences === 0
                  ? 'No structural differences under the current comparison options.'
                  : 'The filters above hide every difference.'}
              </p>
            ) : (
              <ul
                ref={listRef}
                className={`flex max-h-[max(24rem,70dvh)] flex-col gap-xs overflow-y-auto p-sm ${stale ? 'grayscale' : ''}`}
                aria-label="Diff entries"
              >
                {listed.slice(0, listCap).map((idx) => {
                  const entry = entries[idx];
                  if (!entry) return null;
                  const badge = BADGE_LABEL[toneOf(entry)];
                  const isActive = idx === activeDiffIdx;
                  return (
                    <li
                      key={idx}
                      data-entry={idx}
                      data-diff-kind={entry.kind}
                      data-active-diff={isActive ? 'true' : 'false'}
                    >
                      <button
                        type="button"
                        aria-current={isActive ? 'true' : undefined}
                        onClick={() => openInDocuments(idx)}
                        className={`grid w-full cursor-pointer grid-cols-1 gap-sm rounded-base border p-sm text-left font-mono text-mono-sm lg:grid-cols-[5rem_minmax(140px,1fr)_minmax(0,1fr)_minmax(0,1fr)] ${isActive ? 'border-primary bg-primary-container text-on-primary-container' : 'border-border bg-surface hover:bg-surface-secondary'}`}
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
                          {entry.rightValue !== undefined
                            ? `Right: ${entry.rightValue}`
                            : 'Right: —'}
                        </span>
                      </button>
                    </li>
                  );
                })}
                {listed.length > listCap && (
                  <li>
                    <button
                      type="button"
                      className={buttonClass('secondary', 'sm')}
                      onClick={() => setListCap((c) => c + LIST_STEP)}
                    >
                      Show {LIST_STEP} more of {listed.length.toLocaleString('en-US')}
                    </button>
                  </li>
                )}
              </ul>
            )}
          </div>
        )}
      </div>

      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
