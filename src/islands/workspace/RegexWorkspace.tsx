/**
 * Reusable worker-contained Regular Expression tester workspace (`template: 'regex'`).
 *
 * Security & responsiveness:
 *  - Executes RegExp evaluations strictly inside a dedicated Web Worker (`inline: undefined`,
 *    `workerThresholdBytes: 0`) so catastrophic backtracking hits `runner` timeout
 *    termination without freezing the UI thread.
 *  - Renders all matches, capture groups, diagnostics, and replacement previews strictly
 *    as escaped React text nodes.
 *  - Never persists user regex patterns, test strings, or replacements.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { badgeTones, buttonClass } from '../../components/ui/variants';
import type { RegexTestData, RegexTestOptions } from '../../engines/regex-test';
import { checkFileSize, decodeUtf8 } from '../../workspace/files';
import { formatBytes, formatDuration } from '../../workspace/format';
import { PROVISIONAL_LIMITS, type WorkspaceLimits } from '../../workspace/limits';
import { createRunner, fromWebWorker } from '../../workspace/runner';
import { utf8ByteLength } from '../../workspace/utf8';
import { CodeEditor, type EditorHandle } from './CodeEditor';
import { useDarkMode } from './hooks';
import { Icon } from './Icon';
import { RegexReference } from './RegexReference';
import { focusMainAction, Message, StatusRegion, ToolbarButton, WorkspaceFooter } from './parts';

export interface RegexFlagDef {
  flag: 'g' | 'i' | 'm' | 's' | 'u' | 'v' | 'y';
  label: string;
  title: string;
}

const FLAG_DEFS: readonly RegexFlagDef[] = [
  { flag: 'g', label: 'g', title: 'Global: find all matches rather than stopping after the first' },
  { flag: 'i', label: 'i', title: 'Ignore case: case-insensitive matching' },
  { flag: 'm', label: 'm', title: 'Multiline: ^ and $ match line boundaries' },
  { flag: 's', label: 's', title: 'DotAll: . also matches newline characters' },
  { flag: 'u', label: 'u', title: 'Unicode: full code-point and \\u{} escape mode' },
  { flag: 'v', label: 'v', title: 'UnicodeSets (ES2024): set operations & properties of strings' },
  { flag: 'y', label: 'y', title: 'Sticky: match strictly starting at lastIndex' },
];

export interface RegexWorkspaceConfig {
  toolName: string;
  limits?: Partial<WorkspaceLimits>;
  defaultPattern: string;
  defaultFlags: string;
  defaultReplacement?: string;
  sampleInput: string;
  accept: string;
  inputPlaceholder: string;
  autoPreferenceKey: string;
}

export function RegexWorkspace({
  config,
  createWorker,
}: {
  config: RegexWorkspaceConfig;
  createWorker: () => Worker;
}) {
  const limits: WorkspaceLimits = { ...PROVISIONAL_LIMITS, ...config.limits };
  const [session, setSession] = useState(0);
  const dark = useDarkMode();
  const editorRef = useRef<EditorHandle>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const patternRef = useRef<HTMLInputElement>(null);

  const [pattern, setPattern] = useState(config.defaultPattern);
  const [flags, setFlags] = useState(config.defaultFlags);
  const [enableReplace, setEnableReplace] = useState(Boolean(config.defaultReplacement));
  const [replacement, setReplacement] = useState(config.defaultReplacement ?? '');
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
  >('dirty');
  const [data, setData] = useState<RegexTestData | null>(null);
  const [warningMsg, setWarningMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [inputBytes, setInputBytes] = useState(() => utf8ByteLength(config.sampleInput));
  const [durationMs, setDurationMs] = useState<number | null>(null);
  const [copyNote, setCopyNote] = useState<string | null>(null);

  const runIdRef = useRef(0);
  const timerRef = useRef<number | undefined>(undefined);

  const runner = useMemo(
    () =>
      createRunner({
        workerThresholdBytes: 0,
        timeoutMs: limits.timeoutMs,
        createWorker: () => fromWebWorker(createWorker()),
      }),
    [limits.timeoutMs, createWorker],
  );

  useEffect(() => {
    editorRef.current?.setText(config.sampleInput);
  }, [config.sampleInput, session]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== undefined) window.clearTimeout(timerRef.current);
      runner.dispose();
    };
  }, [runner]);

  const supportsV = useMemo(() => {
    try {
      new RegExp('', 'v');
      return true;
    } catch {
      return false;
    }
  }, []);

  async function runTest(override?: {
    text?: string;
    pattern?: string;
    flags?: string;
    enableReplace?: boolean;
    replacement?: string;
  }) {
    const text = override?.text ?? editorRef.current?.getText() ?? '';
    const activePattern = override?.pattern ?? pattern;
    const activeFlags = override?.flags ?? flags;
    const activeReplace = override?.enableReplace ?? enableReplace;
    const activeReplacement = override?.replacement ?? replacement;

    const bytes = utf8ByteLength(text);
    setInputBytes(bytes);
    if (bytes > limits.hardBytes) {
      setData(null);
      setWarningMsg(null);
      setErrorMsg(`Test text exceeds the ${formatBytes(limits.hardBytes)} limit.`);
      setStatus('failed');
      return;
    }

    const thisRun = ++runIdRef.current;
    setStatus('processing');
    setErrorMsg(null);
    setWarningMsg(null);

    const opts: RegexTestOptions = {
      pattern: activePattern,
      flags: activeFlags,
      enableReplace: activeReplace,
      replacement: activeReplacement,
    };

    const outcome = await runner.run(text, opts, { inputBytes: bytes }).promise;
    if (thisRun !== runIdRef.current) return;

    if (outcome.kind === 'cancelled') {
      setStatus('cancelled');
      return;
    }
    if (outcome.kind === 'failed') {
      setData(null);
      setErrorMsg(
        outcome.code === 'TIMEOUT'
          ? `Evaluation timed out after ${formatDuration(limits.timeoutMs)} and the Web Worker was terminated to prevent catastrophic backtracking (ReDoS).`
          : outcome.message,
      );
      setStatus('failed');
      return;
    }

    setDurationMs(outcome.durationMs);
    if (!outcome.result.ok) {
      setData(null);
      setErrorMsg(outcome.result.diagnostics[0]?.message ?? 'Invalid regular expression.');
      setStatus('invalid');
      return;
    }

    const parsed = outcome.result.data as RegexTestData;
    const firstWarn =
      outcome.result.diagnostics.find((d) => d.severity === 'warning')?.message ?? null;
    setData(parsed);
    setWarningMsg(firstWarn);
    setStatus('success');
  }

  function scheduleAuto(override?: {
    text?: string;
    pattern?: string;
    flags?: string;
    enableReplace?: boolean;
    replacement?: string;
  }) {
    if (!auto) {
      if (status !== 'processing') setStatus('dirty');
      return;
    }
    const text = override?.text ?? editorRef.current?.getText() ?? '';
    if (utf8ByteLength(text) > limits.softBytes) {
      setStatus('dirty');
      return;
    }
    if (timerRef.current !== undefined) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      void runTest(override);
    }, 220);
  }

  function toggleFlag(flag: RegexFlagDef['flag']) {
    let next = flags;
    if (next.includes(flag)) {
      next = next.replace(flag, '');
    } else {
      if (flag === 'u') next = next.replace('v', '');
      if (flag === 'v') next = next.replace('u', '');
      next = `${next}${flag}`;
    }
    setFlags(next);
    scheduleAuto({ flags: next });
  }

  function notifyCopy(msg: string) {
    setCopyNote(msg);
    window.setTimeout(() => setCopyNote(null), 2000);
  }

  async function copyText(val: string, label: string) {
    if (!navigator.clipboard?.writeText) {
      notifyCopy('Clipboard unavailable');
      return;
    }
    try {
      await navigator.clipboard.writeText(val);
      notifyCopy(`${label} copied`);
    } catch {
      notifyCopy('Clipboard permission denied');
    }
  }

  async function handlePaste() {
    if (!navigator.clipboard?.readText) {
      notifyCopy('Clipboard read unavailable');
      return;
    }
    try {
      const txt = await navigator.clipboard.readText();
      editorRef.current?.setText(txt);
      setInputBytes(utf8ByteLength(txt));
      scheduleAuto({ text: txt });
    } catch {
      notifyCopy('Clipboard read denied');
    }
  }

  function downloadJson() {
    if (!data) return;
    const payload = {
      pattern: data.pattern,
      flags: data.flags,
      matchCount: data.matchCount,
      truncated: data.truncated,
      matches: data.matches,
      ...(data.replacedText !== undefined ? { replacedText: data.replacedText } : {}),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2) + '\n'], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'regex-matches.json';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function handleFile(file: File | undefined) {
    if (!file) return;
    const tooBig = checkFileSize(file.size, limits.hardBytes);
    if (tooBig) {
      setErrorMsg(tooBig.message);
      setStatus('failed');
      return;
    }
    try {
      const buf = new Uint8Array(await file.arrayBuffer());
      const decoded = decodeUtf8(buf);
      if (!decoded.ok) {
        setErrorMsg(decoded.message);
        setStatus('failed');
        return;
      }
      editorRef.current?.setText(decoded.text);
      const b = utf8ByteLength(decoded.text);
      setInputBytes(b);
      setData(null);
      setErrorMsg(null);
      setWarningMsg(null);
      setStatus('dirty');
    } catch {
      setErrorMsg('Could not read the selected file.');
      setStatus('failed');
    }
  }

  function handleClear() {
    if (timerRef.current !== undefined) window.clearTimeout(timerRef.current);
    runner.cancel();
    runIdRef.current += 1;
    editorRef.current?.setText('');
    setInputBytes(0);
    setData(null);
    setErrorMsg(null);
    setWarningMsg(null);
    setDurationMs(null);
    setCopyNote(null);
    setStatus('empty');
  }

  function handleReset() {
    if (timerRef.current !== undefined) window.clearTimeout(timerRef.current);
    runner.cancel();
    runIdRef.current += 1;
    setPattern(config.defaultPattern);
    setFlags(config.defaultFlags);
    setEnableReplace(Boolean(config.defaultReplacement));
    setReplacement(config.defaultReplacement ?? '');
    setInputBytes(utf8ByteLength(config.sampleInput));
    setData(null);
    setErrorMsg(null);
    setWarningMsg(null);
    setDurationMs(null);
    setCopyNote(null);
    setStatus('dirty');
    setSession((s) => s + 1);
    focusMainAction();
  }

  // Matches stay visible after an edit, so they must say when they are out of date.
  const stale = data !== null && status !== 'success';
  const marks = useMemo(
    () => (stale ? [] : (data?.matches ?? []).map(({ start, end }) => ({ from: start, to: end }))),
    [data, stale],
  );

  function insertIntoPattern(text: string) {
    const field = patternRef.current;
    if (!field) return;
    const from = field.selectionStart ?? pattern.length;
    const next = pattern.slice(0, from) + text + pattern.slice(field.selectionEnd ?? from);
    setPattern(next);
    scheduleAuto({ pattern: next });
    field.focus();
    window.requestAnimationFrame(() =>
      field.setSelectionRange(from + text.length, from + text.length),
    );
  }

  const exportReason = stale ? 'matches are out of date' : 'run a test first';

  const tone =
    status === 'failed' || status === 'invalid'
      ? badgeTones.error
      : status === 'success'
        ? badgeTones.success
        : badgeTones.neutral;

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
        {/* Top regex pattern, flags & primary action bar */}
        <div className="flex flex-col gap-sm rounded-md border border-border bg-surface-secondary p-md">
          <div className="flex flex-col gap-sm lg:flex-row lg:items-end">
            <div className="flex min-w-0 flex-1 flex-col gap-xs">
              <label
                htmlFor="cdt-regex-pattern"
                className="text-label-md text-on-surface-secondary"
              >
                Regular expression (JavaScript ECMAScript)
              </label>
              <div className="flex min-h-control-md min-w-0 items-center rounded-base border border-border-input bg-surface px-sm py-xs focus-within:outline-2 focus-within:outline-primary">
                <span
                  aria-hidden="true"
                  className="font-mono text-body-md text-on-surface-muted select-none"
                >
                  /
                </span>
                <input
                  id="cdt-regex-pattern"
                  ref={patternRef}
                  type="text"
                  value={pattern}
                  spellCheck={false}
                  autoCapitalize="none"
                  autoComplete="off"
                  autoCorrect="off"
                  onChange={(e) => {
                    const v = e.target.value;
                    setPattern(v);
                    scheduleAuto({ pattern: v });
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || !e.shiftKey)) {
                      e.preventDefault();
                      void runTest();
                    }
                  }}
                  placeholder="e.g. (?<year>\d{4})-(\d{2})-(\d{2})"
                  className="min-h-6 min-w-0 flex-1 bg-transparent px-xs font-mono text-body-sm text-on-surface outline-none"
                />
                <span
                  aria-hidden="true"
                  className="font-mono text-body-md text-on-surface-muted select-none"
                >
                  /{flags}
                </span>
              </div>
            </div>

            <fieldset className="flex flex-wrap items-center gap-xs">
              <legend className="mb-xs block text-label-md text-on-surface-secondary">Flags</legend>
              {FLAG_DEFS.map((f) => {
                const active = flags.includes(f.flag);
                const disabled = f.flag === 'v' && !supportsV;
                return (
                  <button
                    key={f.flag}
                    type="button"
                    title={f.title}
                    aria-pressed={active}
                    disabled={disabled}
                    onClick={() => toggleFlag(f.flag)}
                    className={`inline-flex min-h-control-md min-w-9 items-center justify-center rounded-base border px-sm font-mono text-body-sm transition-colors ${
                      active
                        ? 'border-primary bg-primary-container font-semibold text-on-primary-container'
                        : 'border-border-input bg-surface text-on-surface-secondary hover:text-on-surface'
                    } disabled:opacity-40`}
                  >
                    {f.flag}
                    <span className="sr-only"> ({f.title})</span>
                  </button>
                );
              })}
            </fieldset>

            <div className="flex flex-wrap items-center gap-sm">
              {status === 'processing' ? (
                <button
                  type="button"
                  className={buttonClass('secondary', 'md')}
                  data-action="cancel"
                  onClick={() => {
                    runIdRef.current += 1;
                    runner.cancel();
                    setStatus('cancelled');
                    focusMainAction();
                  }}
                >
                  <Icon name="close" size={18} />
                  <span>Cancel</span>
                </button>
              ) : (
                <button
                  type="button"
                  className={buttonClass('primary', 'md')}
                  data-action="process"
                  onClick={() => void runTest()}
                >
                  <Icon name="regular_expression" size={18} />
                  <span>Test Regex</span>
                </button>
              )}

              <button
                type="button"
                className={buttonClass('secondary', 'sm')}
                onClick={handleReset}
              >
                Reset
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-sm border-t border-border pt-sm">
            <div className="flex flex-wrap items-center gap-md">
              <label className="inline-flex min-h-control cursor-pointer items-center gap-sm text-body-sm text-on-surface select-none">
                <input
                  type="checkbox"
                  checked={enableReplace}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setEnableReplace(checked);
                    scheduleAuto({ enableReplace: checked });
                  }}
                  className="cdt-switch"
                />
                <span>Replace preview</span>
              </label>

              <label className="inline-flex min-h-control cursor-pointer items-center gap-sm text-body-sm text-on-surface select-none">
                <input
                  type="checkbox"
                  checked={auto}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setAuto(checked);
                    try {
                      localStorage.setItem(config.autoPreferenceKey, String(checked));
                    } catch {
                      /* ignore storage errors */
                    }
                    if (checked) {
                      void runTest();
                    }
                  }}
                  className="cdt-switch"
                />
                <span>Auto-test</span>
              </label>
            </div>

            <span className="text-body-sm text-on-surface-secondary">
              Runs in isolated Web Worker ({formatDuration(limits.timeoutMs)} timeout)
            </span>
          </div>

          {enableReplace && (
            <div className="flex flex-col gap-xs pt-xs">
              <label
                htmlFor="cdt-regex-replace"
                className="text-label-md text-on-surface-secondary"
              >
                Replacement template (supports <code>$&amp;</code>, <code>$1</code>,{' '}
                <code>$&lt;name&gt;</code>, <code>$$</code>)
              </label>
              <input
                id="cdt-regex-replace"
                type="text"
                value={replacement}
                spellCheck={false}
                autoCapitalize="none"
                autoComplete="off"
                autoCorrect="off"
                onChange={(e) => {
                  const v = e.target.value;
                  setReplacement(v);
                  scheduleAuto({ replacement: v });
                }}
                placeholder="e.g. $2/$3/$<year>"
                className="min-h-control-md rounded-base border border-border-input bg-surface px-sm py-xs font-mono text-body-sm text-on-surface"
              />
            </div>
          )}
        </div>

        <RegexReference onInsert={insertIntoPattern} />

        {errorMsg && (
          <Message
            tone="error"
            role="alert"
            title={status === 'failed' ? 'Evaluation stopped' : 'Invalid regular expression'}
          >
            {errorMsg}
          </Message>
        )}
        <StatusRegion>
          {warningMsg && (
            <Message tone="warning" title="Output limit notice">
              {warningMsg}
            </Message>
          )}
        </StatusRegion>

        {/* Main split workspace: Test text editor + Match inspection */}
        <div className="grid grid-cols-1 gap-md lg:grid-cols-2">
          <div
            className="flex min-w-0 flex-col rounded-md border border-border bg-editor"
            data-panel="input"
          >
            <div className="flex flex-wrap items-center gap-xs rounded-t-md border-b border-border bg-surface-secondary px-sm py-xs">
              <span className="text-label-md text-on-surface">Test text</span>
              <span className="mr-auto font-mono text-body-sm text-on-surface-muted tabular-nums">
                {formatBytes(inputBytes)}
              </span>
              <input
                ref={fileRef}
                type="file"
                accept={config.accept}
                aria-label="Upload test text file"
                className="sr-only"
                tabIndex={-1}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  void handleFile(f);
                }}
              />
              <ToolbarButton icon="content_paste" onClick={() => void handlePaste()}>
                Paste
              </ToolbarButton>
              <ToolbarButton icon="upload" onClick={() => fileRef.current?.click()}>
                Upload
              </ToolbarButton>
              <ToolbarButton
                icon="description"
                onClick={() => {
                  editorRef.current?.setText(config.sampleInput);
                  setInputBytes(utf8ByteLength(config.sampleInput));
                  scheduleAuto({ text: config.sampleInput });
                }}
              >
                Sample
              </ToolbarButton>
              <ToolbarButton icon="delete" onClick={handleClear}>
                Clear
              </ToolbarButton>
              <ToolbarButton icon="wrap_text" pressed={wrap} onClick={() => setWrap((w) => !w)}>
                Wrap
              </ToolbarButton>
            </div>

            <div className="h-[min(48dvh,360px)] min-w-0">
              <CodeEditor
                ref={editorRef}
                label="Test text"
                language="plain"
                marks={marks}
                wrap={wrap}
                dark={dark}
                placeholder={config.inputPlaceholder}
                highlightMaxChars={limits.highlightMaxChars}
                onChange={() => {
                  const txt = editorRef.current?.getText() ?? '';
                  setInputBytes(utf8ByteLength(txt));
                  scheduleAuto({ text: txt });
                }}
                onSubmit={() => void runTest()}
              />
            </div>
          </div>

          <div
            className="flex min-w-0 flex-col rounded-md border border-border bg-surface-secondary"
            data-panel="output"
          >
            <div className="flex flex-wrap items-center gap-xs rounded-t-md border-b border-border px-md py-xs">
              <span className="text-label-md text-on-surface">Matches &amp; capture groups</span>
              <span
                role="status"
                data-stale-badge={stale ? true : undefined}
                className={`inline-flex items-center rounded-full border px-sm py-0.5 font-mono text-[0.75rem] font-medium ${tone}`}
              >
                {status === 'processing'
                  ? 'Running in worker…'
                  : status === 'cancelled'
                    ? 'Cancelled'
                    : status === 'failed'
                      ? 'Timed out / stopped'
                      : status === 'invalid'
                        ? 'Invalid regex'
                        : status === 'dirty' && data
                          ? 'Out of date'
                          : data
                            ? `${data.matchCount} ${data.matchCount === 1 ? 'match' : 'matches'}${data.truncated ? '+' : ''}`
                            : 'Ready'}
              </span>
              {durationMs !== null && status === 'success' && (
                <span className="font-mono text-body-sm text-on-surface-muted tabular-nums">
                  {formatDuration(durationMs)}
                </span>
              )}
              <span role="status" className="mr-auto text-body-sm text-primary">
                {copyNote ?? ''}
              </span>

              <ToolbarButton
                icon="content_copy"
                disabled={!data || data.matchCount === 0 || stale}
                reason={stale ? exportReason : 'run a test with matches first'}
                onClick={() => {
                  if (!data) return;
                  void copyText(data.matches.map((m) => m.match).join('\n'), 'Matches');
                }}
              >
                Copy matches
              </ToolbarButton>
              <ToolbarButton
                icon="download"
                disabled={!data || stale}
                reason={exportReason}
                onClick={downloadJson}
              >
                Download JSON
              </ToolbarButton>
            </div>

            <div
              role="region"
              aria-label="Matches and capture groups"
              // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
              tabIndex={0} // scrollable, so it needs keyboard access
              className={`h-[min(48dvh,360px)] overflow-auto bg-surface p-sm ${stale ? 'grayscale' : ''}`}
            >
              {!data ? (
                <p className="p-sm text-body-sm text-on-surface-secondary">
                  Enter a pattern and test text, then click <strong>Test Regex</strong> (or press{' '}
                  <kbd className="rounded border border-border px-1 font-mono">Ctrl</kbd>+
                  <kbd className="rounded border border-border px-1 font-mono">Enter</kbd>).
                </p>
              ) : data.matches.length === 0 ? (
                <p className="p-sm text-body-sm text-on-surface-secondary">No matches found.</p>
              ) : (
                <table className="w-full border-collapse text-left text-body-sm">
                  <caption className="sr-only">
                    Regular expression matches and capture groups
                  </caption>
                  <thead>
                    <tr className="border-b border-border text-on-surface-muted">
                      <th scope="col" className="px-xs py-1 font-medium">
                        #
                      </th>
                      <th scope="col" className="px-xs py-1 font-medium">
                        Match
                      </th>
                      <th scope="col" className="px-xs py-1 font-medium">
                        Range
                      </th>
                      <th scope="col" className="px-xs py-1 font-medium">
                        Groups
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.matches.map((entry) => (
                      <tr
                        key={`${entry.index}-${entry.start}-${entry.end}`}
                        className="border-b border-border align-top last:border-b-0"
                      >
                        <td className="px-xs py-1.5 font-mono text-on-surface-muted tabular-nums">
                          {entry.index}
                        </td>
                        <td className="max-w-[14rem] px-xs py-1.5 font-mono break-all text-on-surface">
                          {entry.match === '' ? (
                            <span className="text-on-surface-muted italic">(empty match)</span>
                          ) : (
                            <code>{entry.match}</code>
                          )}
                        </td>
                        <td className="px-xs py-1.5 font-mono whitespace-nowrap text-on-surface-muted tabular-nums">
                          <button
                            type="button"
                            className="underline decoration-dotted underline-offset-4 hover:text-on-surface"
                            disabled={stale}
                            onClick={() => editorRef.current?.jumpTo(entry.start)}
                          >
                            [{entry.start}..{entry.end}]
                            <span className="sr-only">, show match {entry.index} in the text</span>
                          </button>
                        </td>
                        <td className="px-xs py-1.5 font-mono text-on-surface">
                          {entry.groups.length === 0 && entry.namedGroups.length === 0 ? (
                            <span className="text-on-surface-muted">—</span>
                          ) : (
                            <div className="flex flex-col gap-0.5">
                              {entry.groups.map((g) => (
                                <div key={`g-${g.index}`}>
                                  <span className="text-on-surface-muted">${g.index}:</span>{' '}
                                  {g.value === null ? (
                                    <span className="text-on-surface-muted italic">
                                      (unmatched)
                                    </span>
                                  ) : (
                                    <code>{g.value}</code>
                                  )}
                                </div>
                              ))}
                              {entry.namedGroups.map((ng, ni) => (
                                <div key={`ng-${ni}-${ng.name}`}>
                                  <span className="text-primary">${`{${ng.name}}`}:</span>{' '}
                                  {ng.value === null ? (
                                    <span className="text-on-surface-muted italic">
                                      (unmatched)
                                    </span>
                                  ) : (
                                    <code>{ng.value}</code>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        {enableReplace && data?.replacedText !== undefined && (
          <div className="flex flex-col gap-xs rounded-md border border-border bg-surface-secondary p-md">
            <div className="flex flex-wrap items-center justify-between gap-sm">
              <span className="text-label-md text-on-surface">Replacement preview</span>
              <ToolbarButton
                icon="content_copy"
                disabled={stale}
                reason={exportReason}
                onClick={() => void copyText(data.replacedText ?? '', 'Replaced text')}
              >
                Copy replaced
              </ToolbarButton>
            </div>
            <pre
              aria-label="Replacement preview"
              role="region"
              // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
              tabIndex={0}
              className={`max-h-60 overflow-auto rounded-base border border-border bg-surface p-sm font-mono text-body-sm whitespace-pre-wrap break-words text-on-surface ${stale ? 'grayscale' : ''}`}
            >
              {data.replacedText}
            </pre>
          </div>
        )}
      </div>

      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
