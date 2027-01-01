/**
 * Reusable formatter/minifier workspace (React island). Deliberately NOT a universal framework:
 * one input → one output, a primary action, a few options, diagnostics, stats — exactly what
 * JSON Minifier (Prompt 11) needs. A tool supplies `config` + `createWorker` (+ optional inline engine).
 *
 * Privacy: user text lives only in the two CodeMirror documents and transient controller/worker
 * memory. Nothing is persisted, logged, put in URLs or sent over the network.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { readAuto } from '../../workspace/auto-preference';
import { badgeTones, buttonClass, type BadgeTone } from '../../components/ui/variants';
import type { IconName } from '../../icons/material-symbols';
import type { Diagnostic, Engine } from '../../workspace/contracts';
import {
  canExport,
  createController,
  isStale,
  type WorkspaceState,
} from '../../workspace/controller';
import { checkFileSize, decodeUtf8 } from '../../workspace/files';
import { formatBytes, formatDuration, formatPercent } from '../../workspace/format';
import { PROVISIONAL_LIMITS, type WorkspaceLimits } from '../../workspace/limits';
import { createRunner, fromWebWorker } from '../../workspace/runner';
import { recallOptions, rememberOptions } from '../../workspace/remembered-options';
import { getTargets, openInTool, type Handover, type OpenTarget } from '../../workspace/handover';
import { utf8ByteLength } from '../../workspace/utf8';
import { AnimationHint } from './AnimationHint';
import { CodeEditor, type EditorHandle } from './CodeEditor';
import { useErrorHelp } from './errorHelp';
import { NextSteps } from './NextSteps';
import type { EditorLanguage } from './editor-languages';
import { useDarkMode, useHandover, useMediaQuery, useWorkspaceState } from './hooks';
import { Icon } from './Icon';
import { NoUpload } from './ImageInput';
import { NextTools } from './OpenFilesIn';
import {
  Disclosure,
  focusMainAction,
  Message,
  PanelTabs,
  SelectionNote,
  SettingsToggle,
  SplitSeparator,
  StaleBadge,
  StatusRegion,
  ToolbarButton,
  WorkspaceFooter,
  type PanelId,
  NoteList,
} from './parts';
import {
  OptionsBar,
  OptionsPanel,
  ResetOptions,
  SettingsSheet,
  type CheckboxOption,
  type OptionValue,
  type SelectOption,
  type TextOption,
} from './OptionsBar';

export type OptionSpec = CheckboxOption | SelectOption | TextOption;

/**
 * Settings that a view offers itself because they come from the visitor's data, such as the names of
 * columns. The engine gets them with the other options. They are never stored.
 */
export interface ViewSettings {
  values: Readonly<Record<string, unknown>>;
  change: (values: Record<string, unknown>) => void;
  /** The view shows an older result. */
  stale: boolean;
  /** Settings are in a column beside the view, or can be shown there. */
  hasPanel: boolean;
  /** That column is put away to make the view wider. */
  isWide: boolean;
}

export interface WorkspaceConfig {
  toolName: string;
  inputLabel: string;
  outputLabel: string;
  language: EditorLanguage;
  /** Highlighting that depends on an option, such as the SQL dialect. Replaces `language`. */
  languageForOptions?: (options: Record<string, unknown>) => EditorLanguage;
  /** Output editor language when different from `language` (e.g. JSON input → YAML/CSV/XML output). */
  outputLanguage?: EditorLanguage;
  /** 'editor' (default) renders read-only CodeMirror; 'report' renders plain text summary without an output editor. */
  outputMode?: 'editor' | 'report';
  /** When true, whitespace-only input is passed to the engine instead of being treated as empty. */
  allowWhitespaceOnly?: boolean;
  /** When true, uploaded/dropped files pass raw file bytes to the engine without UTF-8/newline alteration. */
  binaryUpload?: boolean;
  binaryDownloadName?: string;
  binaryDownloadUploadedSuffix?: string;
  /** Replaces the explanation in the panel of an uploaded file (needs `binaryUpload`). */
  renderBinaryInput?: (bytes: Uint8Array) => ReactNode;
  /** Replaces the "binary data" text in the output panel. `data` is the engine's `data`. */
  renderBinaryOutput?: (data: unknown) => ReactNode;
  /**
   * A second way to show the result, drawn from the engine's `data` and shown first. Buttons switch
   * between it and the output text, which is what Copy and Download always use.
   */
  outputView?: {
    label: string;
    textLabel: string;
    regionLabel: string;
    render: (data: unknown, uploadedName: string | undefined, settings: ViewSettings) => ReactNode;
    /** Buttons in the header of the output, once there is a result. */
    toolbar?: (data: unknown, settings: ViewSettings) => ReactNode;
    /** Settings that come from the data, in a tab of the settings column. */
    panel?: { tab: string; render: (data: unknown, settings: ViewSettings) => ReactNode };
    /** The view has its own export buttons, so the text output and its buttons are not offered. */
    ownExport?: boolean;
    /** Offered only when the engine returned `data`. */
    optional?: boolean;
    /** Starts with the output text instead of this view. */
    textFirst?: boolean;
  };
  /** Offers the text result as a tree as well. Copy and Download keep using the text. */
  outputTree?: (text: string) => ReactNode;
  /** File type of a binary result, when the engine knows it. */
  binaryFileType?: (data: unknown) => { extension: string; mime: string };
  sampleInput: string;
  processLabel: string;
  processIcon?: IconName;
  validLabel: string;
  invalidLabel: string;
  autoPreferenceKey?: string;
  /** For tools whose purpose is a smaller file: shows how much was saved. */
  showSavings?: boolean;
  /** Heading over several notes; one note stands alone. */
  notesTitle?: string;
  downloadName: string;
  downloadUploadedSuffix?: string;
  downloadMime: string;
  accept: string;
  inputPlaceholder: string;
  /** More height for results that are pictures. */
  tall?: boolean;
  /** Width of the input at the start, in percent. */
  split?: number;
  /** On wide screens the input can be put away, so that a drawing gets the whole width. */
  hideableInput?: boolean;
  /** Wrap long input lines from the start; for prose. Off by default. */
  wrapInput?: boolean;
  outputPlaceholder: string;
  acceptOutputLabel?: string;
  /** The input may be an animation, which has a tool of its own. */
  offersPlayer?: boolean;
  dataHandlingHref?: string;
  options: readonly OptionSpec[];
  /** Overrides for the PROVISIONAL limits (src/workspace/limits.ts). */
  limits?: Partial<WorkspaceLimits>;
}

export interface ToolWorkspaceProps<O> {
  onReset?: () => void;
  config: WorkspaceConfig;
  /** Must create the tool's own module worker (a static `new URL(…, import.meta.url)` in the tool island). */
  createWorker: () => Worker;
  /** Optional main-thread engine for inputs ≤ limits.workerThresholdBytes. */
  inlineEngine?: Engine<O>;
}

/** `quiet` is for screen readers only: the page already shows the change, such as an opened file. */
type Notice = { tone: 'success' | 'error' | 'info' | 'quiet'; text: string };

/** The part of a very long result that the editor shows, cut at the end of a line. */
function previewOf(output: string, max: number): string {
  if (output.length <= max) return output;
  const lineEnd = output.lastIndexOf('\n', max);
  return output.slice(0, lineEnd > 0 ? lineEnd : max);
}

function renderBytes(bytes: number) {
  const formatted = formatBytes(bytes);
  return bytes >= 1_000_000 ? (
    <>
      {formatted}
      <span className="sr-only"> ({bytes.toLocaleString('en-US')} bytes)</span>
    </>
  ) : (
    formatted
  );
}

/** Problems with the size of the whole input, not with one place in it. */
const TOO_LARGE = new Set(['INPUT_TOO_LARGE', 'INPUT_TOO_COMPLEX', 'OUTPUT_TOO_LARGE']);

function badgeFor(
  state: WorkspaceState,
  config: WorkspaceConfig,
): { tone: BadgeTone; icon: IconName; text: string } {
  const errors = Math.max(1, state.diagnostics.filter((d) => d.severity === 'error').length);
  switch (state.status) {
    case 'empty':
      return { tone: 'neutral', icon: 'info', text: 'Ready' };
    case 'dirty':
      return {
        tone: 'neutral',
        icon: 'info',
        text: state.auto && !state.autoSuspended ? 'Updating…' : 'Edited, not updated yet',
      };
    case 'processing':
      return { tone: 'info', icon: 'info', text: 'Processing…' };
    case 'success':
      return { tone: 'success', icon: 'check_circle', text: config.validLabel };
    case 'invalid': {
      const limitCode = state.diagnostics.find(
        (d) => d.severity === 'error' && (TOO_LARGE.has(d.code) || d.code === 'INPUT_TOO_DEEP'),
      );
      return {
        tone: 'error',
        icon: 'error',
        text: limitCode
          ? 'Too large'
          : `${config.invalidLabel} (${errors} error${errors === 1 ? '' : 's'})`,
      };
    }
    case 'cancelled':
      return { tone: 'warning', icon: 'warning', text: 'Cancelled' };
    case 'failed':
      return { tone: 'error', icon: 'error', text: 'Failed' };
  }
}

function defaultOptions(specs: readonly OptionSpec[]): Record<string, boolean | string> {
  return Object.fromEntries(specs.map((s) => [s.id, s.default]));
}

/** The settings chosen on an earlier visit. */
function firstOptions(config: WorkspaceConfig): Record<string, boolean | string> {
  // This workspace has no number settings.
  return recallOptions(toolIdOf(config), config.options) as Record<string, boolean | string>;
}

const toolIdOf = (config: WorkspaceConfig) => config.autoPreferenceKey?.replace('cdt:ws:', '');

/** From this many settings on, a wide screen shows them beside the editors. */
const PANEL_FROM = 4;

export function ToolWorkspace<O>({
  config,
  createWorker,
  inlineEngine,
  onReset,
}: ToolWorkspaceProps<O>) {
  // A plain stable {current} holder (not useRef) so the controller's lazy getter can read it.
  const [editorIn] = useState<{ current: EditorHandle | null }>(() => ({ current: null }));
  const editorOut = useRef<EditorHandle>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const [uploadedName, setUploadedName] = useState<string>();
  const [binaryFile, setBinaryFile] = useState<{ name: string; bytes: Uint8Array } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const limits = useMemo<WorkspaceLimits>(
    () => ({ ...PROVISIONAL_LIMITS, ...config.limits }),
    [config.limits],
  );

  // The controller reads the editor lazily (getInput), only from event handlers/timers — never during render.
  const [controller] = useState(() => {
    const runner = createRunner({
      createWorker: () => fromWebWorker(createWorker()),
      // The engine's option type is private to the tool; the controller only forwards them.
      inline: inlineEngine as Engine<unknown> | undefined,
      workerThresholdBytes: limits.workerThresholdBytes,
      timeoutMs: limits.timeoutMs,
    });
    return createController({
      ...(config.autoPreferenceKey &&
        !config.allowWhitespaceOnly && {
          isBlank: (input: string) => /^\uFEFF?[\x20\t\r\n]*$/.test(input),
        }),
      getInput: () => editorIn.current?.getText() ?? '',
      runner,
      limits,
      auto: config.autoPreferenceKey ? readAuto(config.autoPreferenceKey) : true,
      options: firstOptions(config),
    });
  });
  useEffect(() => () => controller.dispose(), [controller]);

  const state = useWorkspaceState(controller);
  const dark = useDarkMode();
  const isDesktop = useMediaQuery('(min-width: 1024px)');

  const [optionValues, setOptionValues] = useState(() => firstOptions(config));
  const [viewValues, setViewValues] = useState<Readonly<Record<string, unknown>>>({});
  const [wrapInput, setWrapInput] = useState(config.wrapInput ?? false);
  const [wrapOutput, setWrapOutput] = useState(true);
  const [expanded, setExpanded] = useState(false);
  // Beside a settings column the two panes share what is left, or the input's buttons wrap.
  const [split, setSplit] = useState(() =>
    config.options.length >= PANEL_FROM ? Math.max(config.split ?? 50, 50) : (config.split ?? 50),
  );
  const [inputAway, setInputAway] = useState(false);
  const [settingsAway, setSettingsAway] = useState(false);
  const [tab, setTab] = useState<PanelId>('input');
  const [history, setHistory] = useState({ canUndo: false, canRedo: false });
  const [cursor, setCursor] = useState({ line: 1, column: 1 });
  const [notice, setNotice] = useState<Notice | null>(null);
  const [degraded, setDegraded] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [switchAfterRun, setSwitchAfterRun] = useState(false);
  const [showView, setShowView] = useState(config.outputView?.textFirst !== true);
  const [asTree, setAsTree] = useState(false);

  const stale = isStale(state);
  const exportable = canExport(state);
  const binaryOutputData =
    typeof state.outputData === 'object' &&
    state.outputData !== null &&
    (state.outputData as { isBinary?: unknown }).isBinary === true &&
    (state.outputData as { bytes?: unknown }).bytes instanceof Uint8Array
      ? (state.outputData as { bytes: Uint8Array }).bytes
      : null;
  const isBinaryOutput = binaryOutputData !== null;
  const outputView =
    config.outputView?.optional && (state.outputData ?? null) === null
      ? undefined
      : config.outputView;
  const view = showView ? outputView : undefined;
  const treeShown = asTree && config.outputTree !== undefined;
  const copyLabel = outputView && !outputView.optional ? `Copy ${outputView.textLabel}` : 'Copy';
  const copyable = exportable && !isBinaryOutput;
  const ownExport = config.outputView?.ownExport === true;
  const processing = state.status === 'processing';
  const badge = badgeFor(state, config);
  const firstError = state.diagnostics.find((d) => d.severity === 'error');
  const warnings = state.diagnostics.filter((d) => d.severity === 'warning');
  const infos = state.diagnostics.filter((d) => d.severity === 'info');
  const exportReason = stale ? 'output is out of date' : 'nothing to export yet';
  const copyReason = isBinaryOutput
    ? 'binary output cannot be copied as text; use Download'
    : exportReason;
  const hasOptions = config.options.length > 0;
  const inputIsEmpty = state.isEmpty && !binaryFile;
  /** Nothing has been asked for yet, so there is nothing to act on. */
  const idle = state.status === 'empty';
  const resetOptions = () => changeOptions(defaultOptions(config.options));
  const optionProps = {
    options: config.options,
    values: optionValues,
    onChange: (id: string, value: OptionValue) => setOption(id, value as boolean | string),
  };

  useEffect(() => {
    gridRef.current?.style.setProperty('--cdt-split', `${split}%`); // CSSOM: allowed by CSP
  }, [split]);

  useEffect(() => {
    if (!notice || notice.tone === 'error') return; // an error stays until the next action
    const id = window.setTimeout(() => setNotice(null), 6000);
    return () => window.clearTimeout(id);
  }, [notice]);

  // After an explicit manual run succeeds on a narrow screen, show the output (never while typing).
  if (switchAfterRun && !processing) {
    setSwitchAfterRun(false);
    if (state.status === 'success' && !isDesktop) setTab('output');
  }

  const notify = (tone: Notice['tone'], text: string) => setNotice({ tone, text });

  const [targets] = useState(getTargets);
  const [selection, setSelection] = useState<Handover['selection']>();
  useHandover({
    getTexts: () => [editorIn.current?.getText() ?? ''],
    receive: ({ texts, files, from, selection: origin }) => {
      setSelection(origin);
      if (files?.[0]) void readFile(files[0]);
      if (!texts[0]) return;
      editorIn.current?.setText(texts[0]);
      if (from) notify('info', `Loaded the result of ${from}.`);
    },
    run: ({ selection: origin, files }) => {
      if (!files) runNow(); // a file runs once it is read
      if (origin === 'unread') editorIn.current?.focus();
      else focusMainAction();
    },
  });

  function openIn(target: OpenTarget) {
    if (!copyable || state.output === null) return;
    notify('info', `Opening ${target.name}…`);
    openInTool(target.slug, { texts: [state.output], from: config.toolName }).catch(() =>
      notify('error', `${target.name} could not be opened. Check your connection and try again.`),
    );
  }

  const hasNextSteps =
    state.status === 'success' && !stale && copyable && !ownExport && targets.length > 0;
  const isJson = config.language === 'json' && !config.languageForOptions;
  const help = useErrorHelp(
    isJson && state.status === 'invalid' && firstError && !TOO_LARGE.has(firstError.code)
      ? state.diagnostics
      : null,
    () => editorIn.current?.getText() ?? '',
    toolIdOf(config) ?? '',
  );

  function takeTo(slug: string) {
    const text = editorIn.current?.getText() ?? '';
    openInTool(slug, { texts: [text] }).catch(() =>
      notify('error', 'That tool could not be opened. Check your connection and try again.'),
    );
  }

  function clearBinaryFile() {
    if (binaryFile === null) return false;
    controller.setBinaryInput(null);
    setBinaryFile(null);
    return true;
  }

  function loadText(text: string, sourceName?: string, skipSizeCheck = false) {
    if (!skipSizeCheck && utf8ByteLength(text) > limits.hardBytes) {
      notify(
        'error',
        `That text was not loaded. This tool takes up to ${formatBytes(limits.hardBytes)}.`,
      );
      return;
    }
    clearBinaryFile();
    setUploadedName(undefined);
    editorIn.current?.setText(text);
    setTab('input');
    if (sourceName) notify('quiet', `Loaded ${sourceName}.`);
  }

  async function readFile(file: File) {
    const tooLarge = checkFileSize(file.size, limits.hardBytes); // before reading anything
    if (tooLarge) return notify('error', tooLarge.message);
    try {
      const rawBytes = new Uint8Array(await file.arrayBuffer());
      if (config.binaryUpload) {
        controller.setBinaryInput(null);
        editorIn.current?.setText('');
        const fileObj = { name: file.name, bytes: rawBytes };
        setBinaryFile(fileObj);
        setUploadedName(file.name);
        setTab('input');
        controller.setBinaryInput(fileObj);
        notify('quiet', `Loaded ${file.name} (${formatBytes(rawBytes.length)}).`);
        return;
      }
      const decoded = decodeUtf8(rawBytes);
      if (!decoded.ok) return notify('error', decoded.message);
      loadText(decoded.text, undefined, true);
      setUploadedName(file.name);
      notify(
        'quiet',
        decoded.bomRemoved
          ? `Loaded ${file.name} (${formatBytes(file.size)}, byte order mark removed).`
          : `Loaded ${file.name} (${formatBytes(file.size)}).`,
      );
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

  async function copy() {
    if (!copyable || state.output === null) return;
    try {
      await navigator.clipboard.writeText(state.output);
      notify('success', 'Copied the output to the clipboard.');
    } catch {
      notify('error', 'Copying was blocked by the browser. Select the output and press Ctrl/⌘+C.');
    }
  }

  function download() {
    if (!exportable) return;
    const fileType = binaryOutputData ? config.binaryFileType?.(state.outputData) : undefined;
    const blob = binaryOutputData
      ? new Blob([binaryOutputData as Uint8Array<ArrayBuffer>], {
          type: fileType?.mime ?? 'application/octet-stream',
        })
      : state.output !== null
        ? new Blob([state.output], { type: config.downloadMime })
        : null;
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const fallbackName = binaryOutputData
      ? (config.binaryDownloadName ?? 'decoded.bin')
      : config.downloadName;
    const uploadedSuffix = binaryOutputData
      ? config.binaryDownloadUploadedSuffix
      : config.downloadUploadedSuffix;
    a.download =
      (uploadedName && uploadedSuffix
        ? uploadedName.replace(/\.[^.]+$/i, '') + uploadedSuffix
        : fallbackName) + (fileType ? `.${fileType.extension}` : '');
    document.body.append(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('success', `Downloaded ${a.download}.`);
  }

  function runNow() {
    setSwitchAfterRun(true);
    controller.process();
  }

  function jump(d: Diagnostic) {
    setTab('input');
    window.requestAnimationFrame(() => editorIn.current?.jumpTo(d.offset));
  }

  function applyFix(d: Diagnostic) {
    if (!d.fix) return;
    editorIn.current?.applyEdits(d.fix.edits);
    controller.process();
    editorIn.current?.focus(); // the button that was pressed disappears
    notify('info', `Applied: ${d.fix.label}. Use Undo to revert.`);
  }

  function setAuto(on: boolean) {
    controller.setAuto(on);
    if (!config.autoPreferenceKey) return;
    try {
      localStorage.setItem(config.autoPreferenceKey, String(on));
    } catch {
      /* The current session still uses the selected preference. */
    }
  }

  function setOption(id: string, value: boolean | string) {
    changeOptions({ ...optionValues, [id]: value });
  }

  function changeOptions(next: Record<string, boolean | string>) {
    setOptionValues(next);
    controller.setOptions({ ...next, ...viewValues });
    rememberOptions(toolIdOf(config), config.options, next);
  }

  function changeViewValues(changed: Record<string, unknown>) {
    const next = { ...viewValues, ...changed };
    setViewValues(next);
    controller.setOptions({ ...optionValues, ...next });
  }

  const editorHeight = expanded
    ? 'h-[min(85dvh,1000px)]'
    : config.tall
      ? 'cdt-editor-h cdt-tall-h'
      : 'cdt-editor-h';
  const panelBase = '@container flex min-w-0 flex-col rounded-md border border-border bg-editor';
  const hideInactive = (id: PanelId) => (tab === id ? '' : 'max-lg:hidden');
  const preview = useMemo(
    () => previewOf(state.output ?? '', limits.previewMaxChars),
    [state.output, limits.previewMaxChars],
  );
  const statsClass = stale ? 'grayscale' : '';
  const toolbar =
    'flex flex-wrap items-center gap-xs rounded-t-md border-b border-border bg-surface-secondary px-sm py-xs';
  const historyButtons = (
    <>
      <ToolbarButton
        icon="undo"
        onClick={() => editorIn.current?.undo()}
        disabled={!history.canUndo}
        reason="nothing to undo"
      >
        Undo
      </ToolbarButton>
      <ToolbarButton
        icon="redo"
        onClick={() => editorIn.current?.redo()}
        disabled={!history.canRedo}
        reason="nothing to redo"
      >
        Redo
      </ToolbarButton>
    </>
  );
  // Many settings would stretch over several loose rows, so they get a column of their own (ADR-119).
  const canHide = isDesktop && config.options.length >= PANEL_FROM;
  const hasPanel = canHide && !settingsAway;
  const hasBar = hasOptions && isDesktop && !canHide;
  const viewSettings: ViewSettings = {
    values: viewValues,
    change: changeViewValues,
    stale,
    hasPanel: canHide,
    isWide: canHide && settingsAway,
  };
  const changed = config.options.some((o) => optionValues[o.id] !== o.default);
  const inputButtons = (
    <>
      <ToolbarButton
        icon="content_paste"
        variant={inputIsEmpty ? 'primary' : 'secondary'}
        onClick={() => void paste()}
      >
        Paste
      </ToolbarButton>
      <ToolbarButton icon="upload" variant="secondary" onClick={() => fileRef.current?.click()}>
        Open a file
      </ToolbarButton>
      <ToolbarButton
        icon="description"
        variant="neutral"
        onClick={() => loadText(config.sampleInput)}
      >
        Sample
      </ToolbarButton>
    </>
  );
  const panelRole = isDesktop ? { role: 'group' as const } : { role: 'tabpanel' as const };

  return (
    <section
      aria-labelledby="ws-heading"
      className="flex flex-col gap-md"
      data-workspace
      data-status={state.status}
      data-stale={stale ? 'true' : 'false'}
    >
      <h2 id="ws-heading" className="sr-only">
        {config.toolName} workspace
      </h2>

      <div className="cdt-card">
        <div
          role="group"
          aria-label="Processing"
          className="flex flex-wrap items-center gap-sm rounded-md border border-border bg-surface-secondary p-sm"
        >
          <button
            type="button"
            className={`${buttonClass(inputIsEmpty ? 'secondary' : 'primary', 'md')} max-lg:min-h-12 max-lg:grow`}
            aria-keyshortcuts="Control+Enter Meta+Enter"
            aria-disabled={(state.isEmpty && !binaryFile) || processing ? 'true' : undefined}
            onClick={() => {
              if ((!state.isEmpty || binaryFile) && !processing) runNow();
            }}
            data-action="process"
          >
            <Icon name={config.processIcon ?? 'compress'} size={18} />
            {processing ? 'Processing…' : config.processLabel}
          </button>
          {onReset && !isDesktop && !ownExport && !idle && (
            <>
              <ToolbarButton
                variant="secondary"
                iconOnPhone
                icon="content_copy"
                onClick={() => void copy()}
                disabled={!copyable}
                reason={copyReason}
              >
                {copyLabel}
              </ToolbarButton>
              <ToolbarButton
                variant="secondary"
                iconOnPhone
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
                controller.cancel();
                focusMainAction();
              }}
              data-action="cancel"
            >
              <Icon name="close" size={18} />
              Cancel
            </button>
          )}
          {hasBar && <span aria-hidden="true" className="h-6 w-px bg-border-strong" />}
          {hasBar && <OptionsBar {...optionProps} />}
          {(isDesktop || !hasOptions) && (
            <label className="inline-flex min-h-control cursor-pointer items-center gap-sm px-md text-label-md text-on-surface select-none">
              <input
                type="checkbox"
                className="cdt-switch"
                checked={state.auto}
                onChange={(e) => setAuto(e.target.checked)}
              />
              <span>Update as you type</span>
            </label>
          )}
          {canHide && (
            <span className="ml-auto">
              <SettingsToggle
                isHidden={settingsAway}
                onToggle={() => {
                  setSettingsAway(!settingsAway);
                  setSplit(settingsAway ? Math.max(config.split ?? 50, 50) : (config.split ?? 50));
                }}
              />
            </span>
          )}
          {hasBar && changed && (
            <span className="ml-auto">
              <ResetOptions
                options={config.options}
                values={optionValues}
                onReset={() => {
                  resetOptions();
                  focusMainAction(); // the button goes away
                }}
              />
            </span>
          )}
        </div>

        <StatusRegion>
          {state.autoSuspended && (
            <Message tone="info" title={`Select ${config.processLabel} to update the result`}>
              Large texts do not update while you type.
            </Message>
          )}
          {degraded && (
            <Message tone="info">Colors and undo are off for a text this large.</Message>
          )}

          {state.status === 'cancelled' && (
            <Message tone="warning" title="Cancelled">
              The output is out of date.
            </Message>
          )}
          {warnings.length > 0 && state.status === 'success' && (
            <Message
              tone="warning"
              title={warnings.length === 1 ? undefined : `${warnings.length} warnings`}
              actions={
                config.acceptOutputLabel &&
                exportable &&
                state.output !== null &&
                warnings.some((w) => w.code === 'REPAIR_APPLIED') ? (
                  <button
                    type="button"
                    className={buttonClass('secondary', 'sm')}
                    data-action="accept-repaired"
                    onClick={() => {
                      const text = state.output;
                      if (text === null) return;
                      editorIn.current?.applyEdits([
                        { from: 0, to: editorIn.current.getText().length, insert: text },
                      ]);
                      controller.process();
                      editorIn.current?.focus();
                      notify('info', 'Applied repaired JSON to input. Use Undo to revert.');
                    }}
                  >
                    {config.acceptOutputLabel}
                  </button>
                ) : undefined
              }
            >
              <NoteList notes={warnings} onJump={jump} hidden="Warning: " />
            </Message>
          )}
          {infos.length > 0 && state.status === 'success' && (
            <Message
              tone="info"
              title={
                config.notesTitle ?? (infos.length === 1 ? undefined : `${infos.length} notes`)
              }
            >
              <NoteList notes={infos} onJump={jump} asList={config.notesTitle !== undefined} />
            </Message>
          )}
        </StatusRegion>

        {state.status === 'invalid' && firstError && (
          <Message
            tone="error"
            role="alert"
            title={
              TOO_LARGE.has(firstError.code)
                ? 'This is too large for the tool'
                : (help?.title ?? `Error at line ${firstError.line}, column ${firstError.column}`)
            }
            actions={
              <>
                {help?.actions.map((action, i) => (
                  <button
                    key={action.slug}
                    type="button"
                    className={buttonClass(i === 0 ? 'primary' : 'secondary', 'sm')}
                    onClick={() => takeTo(action.slug)}
                  >
                    {action.label}
                  </button>
                ))}
                {!TOO_LARGE.has(firstError.code) && !help?.title && (
                  <button
                    type="button"
                    className={buttonClass('secondary', 'sm')}
                    onClick={() => jump(firstError)}
                  >
                    Jump to line {firstError.line}, col {firstError.column}
                  </button>
                )}
                {firstError.fix && !help?.title && (
                  <button
                    type="button"
                    className={buttonClass('secondary', 'sm')}
                    onClick={() => applyFix(firstError)}
                  >
                    {firstError.fix.label}
                  </button>
                )}
              </>
            }
          >
            {help?.message ?? firstError.message}
          </Message>
        )}
        {state.status === 'failed' && state.failure && (
          <Message
            tone="error"
            role="alert"
            title={
              state.failure.code === 'INPUT_TOO_LARGE'
                ? 'This is too large for the tool'
                : 'This did not work'
            }
            actions={
              state.failure.code !== 'INPUT_TOO_LARGE' && (
                <button
                  type="button"
                  className={buttonClass('secondary', 'sm')}
                  onClick={() => {
                    runNow();
                    focusMainAction();
                  }}
                >
                  Try again
                </button>
              )
            }
          >
            {state.failure.message}
          </Message>
        )}
        <div
          role="status"
          data-notice={notice?.tone}
          className={
            !notice || notice.tone === 'quiet'
              ? 'sr-only'
              : notice.tone === 'error'
                ? undefined
                : 'px-md py-sm text-label-md text-on-surface-secondary'
          }
        >
          {notice?.tone === 'error' ? <Message tone="error" title={notice.text} /> : notice?.text}
        </div>
        <SelectionNote
          className="min-h-control px-md py-xs"
          selection={selection}
          isEmpty={state.isEmpty && !binaryFile}
          onClear={() => {
            editorIn.current?.setText('');
            editorIn.current?.focus();
          }}
        />

        {config.offersPlayer && (
          <AnimationHint
            toolName={config.toolName}
            revision={exportable ? state.outputRevision : null}
            getText={() => editorIn.current?.getText() ?? ''}
          />
        )}

        <PanelTabs
          active={tab}
          onChange={setTab}
          inputLabel={config.inputLabel}
          outputLabel={config.outputLabel}
        />
        {hasOptions && !isDesktop && (
          <div>
            <SettingsSheet {...optionProps} onReset={resetOptions}>
              <div className="flex items-center justify-between gap-md border-b border-border px-md py-sm">
                <span className="flex min-w-0 flex-col text-label-lg text-on-surface">
                  <label htmlFor="ws-auto">Update as you type</label>
                  <span id="ws-auto-hint" className="text-body-sm text-on-surface-secondary">
                    Runs shortly after you stop typing.
                  </span>
                </span>
                <input
                  id="ws-auto"
                  type="checkbox"
                  className="cdt-switch"
                  aria-describedby="ws-auto-hint"
                  checked={state.auto}
                  onChange={(e) => setAuto(e.target.checked)}
                />
              </div>
            </SettingsSheet>
          </div>
        )}

        <div className="flex">
          <div
            ref={gridRef}
            className={`grid min-w-0 flex-1 grid-cols-1 gap-md lg:gap-0 ${isDesktop && inputAway ? '' : 'lg:grid-cols-[var(--cdt-split,50%)_8px_minmax(0,1fr)]'}`}
            data-panels
          >
            <div
              {...panelRole}
              {...(isDesktop
                ? { 'aria-label': config.inputLabel }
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
                e.stopPropagation(); // keep CodeMirror's own file-drop handler (no size check) out of it
                setDragOver(false);
                void readFile(file);
              }}
              data-panel="input"
              hidden={isDesktop && inputAway}
            >
              <div className={toolbar}>
                <span className="min-w-0 flex-1 basis-14 truncate text-label-md text-on-surface max-lg:hidden @max-md:sr-only">
                  {config.inputLabel}
                </span>
                {inputButtons}
                {!inputIsEmpty && (
                  <ToolbarButton
                    compact
                    icon="delete"
                    variant="danger"
                    onClick={() => {
                      const hadBinary = clearBinaryFile();
                      setUploadedName(undefined);
                      const wasEmptyText = (editorIn.current?.getText().length ?? 0) === 0;
                      editorIn.current?.setText('');
                      if (hadBinary && wasEmptyText) controller.edit({ length: 0 });
                      editorIn.current?.focus();
                    }}
                  >
                    Clear
                  </ToolbarButton>
                )}
                <Disclosure
                  variant="secondary"
                  panelClassName="right-0 flex w-52 flex-col items-stretch p-xs"
                  label={
                    <>
                      <Icon name="history" size={16} />
                      Edit
                    </>
                  }
                >
                  {historyButtons}
                  <ToolbarButton
                    icon="wrap_text"
                    pressed={wrapInput}
                    onClick={() => setWrapInput((w) => !w)}
                  >
                    Wrap
                  </ToolbarButton>
                  <ToolbarButton
                    closesMenu
                    icon="search"
                    onClick={() => editorIn.current?.openSearch()}
                    disabled={state.isEmpty}
                    reason="the input is empty"
                  >
                    Find
                  </ToolbarButton>
                  {onReset && (
                    <ToolbarButton
                      icon="delete"
                      onClick={() => {
                        onReset();
                        focusMainAction();
                      }}
                    >
                      Clear all and history
                    </ToolbarButton>
                  )}
                </Disclosure>
                <input
                  ref={fileRef}
                  type="file"
                  accept={config.accept}
                  className="sr-only"
                  tabIndex={-1}
                  aria-label={`Upload a file into ${config.inputLabel}`}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = ''; // allow re-selecting the same file
                    if (file) void readFile(file);
                  }}
                />
              </div>
              <div className={`relative overflow-hidden rounded-b-md ${editorHeight}`}>
                {binaryFile && (
                  <div
                    role="region"
                    aria-label="Loaded binary file"
                    data-binary-input
                    className="flex h-full flex-col justify-center gap-sm bg-editor p-lg text-on-editor"
                  >
                    <p className="font-mono text-mono-sm text-on-surface">
                      <strong>{binaryFile.name}</strong>, {formatBytes(binaryFile.bytes.length)}
                    </p>
                    {config.renderBinaryInput?.(binaryFile.bytes) ?? (
                      <p className="text-body-sm text-on-surface-secondary">
                        The file is used exactly as it is. Select Clear to go back to text.
                      </p>
                    )}
                  </div>
                )}
                <div className={binaryFile ? 'hidden' : 'h-full'}>
                  <CodeEditor
                    ref={editorIn}
                    errorOffset={firstError?.offset}
                    label={config.inputLabel}
                    language={config.languageForOptions?.(optionValues) ?? config.language}
                    wrap={wrapInput}
                    dark={dark}
                    placeholder={config.inputPlaceholder}
                    highlightMaxChars={limits.highlightMaxChars}
                    onChange={(info) => {
                      setNotice((n) => (n?.tone === 'error' ? null : n));
                      if (binaryFile === null) controller.edit(info);
                    }}
                    onCursor={setCursor}
                    onHistory={setHistory}
                    onSubmit={runNow}
                    onDegraded={setDegraded}
                  />
                </div>
              </div>
            </div>

            {!(isDesktop && inputAway) && (
              <SplitSeparator value={split} onChange={setSplit} containerRef={gridRef} />
            )}

            <div
              {...panelRole}
              {...(isDesktop
                ? { 'aria-label': config.outputLabel }
                : { id: 'ws-panel-output', 'aria-labelledby': 'ws-tab-output' })}
              className={`${panelBase} ${hideInactive('output')}`}
              data-panel="output"
            >
              <div className={toolbar}>
                <div className="flex flex-1 items-center gap-sm">
                  {config.outputTree && !idle && (
                    <div role="group" aria-label="Show the result as" className="cdt-segmented">
                      {[false, true].map((tree) => (
                        <button
                          key={String(tree)}
                          type="button"
                          aria-pressed={asTree === tree}
                          onClick={() => setAsTree(tree)}
                        >
                          {tree ? 'Tree' : 'Text'}
                        </button>
                      ))}
                    </div>
                  )}
                  {outputView && !ownExport ? (
                    <div role="group" aria-label="Show the result as" className="flex gap-xs">
                      {[true, false].map((asView) => (
                        <button
                          key={String(asView)}
                          type="button"
                          aria-pressed={showView === asView}
                          onClick={() => setShowView(asView)}
                          className={buttonClass(showView === asView ? 'secondary' : 'ghost', 'sm')}
                        >
                          {asView ? outputView.label : outputView.textLabel}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <>
                      <span
                        className={`w-16 max-w-max grow truncate text-label-md text-on-surface max-lg:hidden ${config.outputTree && !idle ? 'sr-only' : ''}`}
                      >
                        {config.outputLabel}
                      </span>
                    </>
                  )}
                  {stale && <StaleBadge />}
                </div>
                {config.hideableInput && isDesktop && (
                  <ToolbarButton
                    icon={inputAway ? 'data_object' : 'fit_screen'}
                    variant="secondary"
                    onClick={() => setInputAway(!inputAway)}
                  >
                    {inputAway ? 'Edit data' : 'Hide data'}
                  </ToolbarButton>
                )}
                {!idle &&
                  view?.toolbar &&
                  (state.outputData ?? null) !== null &&
                  view.toolbar(state.outputData, viewSettings)}
                {!idle && !view?.toolbar && (
                  <>
                    <Disclosure
                      variant="secondary"
                      panelClassName="right-0 flex max-h-80 w-56 flex-col items-stretch overflow-y-auto p-xs"
                      label={
                        <>
                          <Icon name="keyboard_arrow_down" size={16} />
                          <span className={onReset ? undefined : 'max-sm:sr-only'}>More</span>
                        </>
                      }
                    >
                      {config.outputMode !== 'report' && !isBinaryOutput && !view && (
                        <ToolbarButton
                          closesMenu
                          icon="search"
                          onClick={() => editorOut.current?.openSearch()}
                          disabled={!state.output}
                          reason="there is no output yet"
                        >
                          Find
                        </ToolbarButton>
                      )}
                      {config.outputMode !== 'report' && !isBinaryOutput && !view && (
                        <ToolbarButton
                          icon="wrap_text"
                          pressed={wrapOutput}
                          onClick={() => setWrapOutput((w) => !w)}
                        >
                          Wrap
                        </ToolbarButton>
                      )}
                      <ToolbarButton
                        icon={expanded ? 'fullscreen_exit' : 'fullscreen'}
                        pressed={expanded}
                        onClick={() => setExpanded((x) => !x)}
                      >
                        {expanded ? 'Shrink' : 'Enlarge'}
                      </ToolbarButton>
                      {targets.length > 0 && !ownExport && (
                        <div
                          role="group"
                          aria-label="Open in"
                          className="flex flex-col items-stretch"
                        >
                          <span className="px-sm pt-sm text-label-sm text-on-surface-muted">
                            Open in
                          </span>
                          {targets.map((target) => (
                            <button
                              key={target.slug}
                              type="button"
                              className={`${buttonClass('ghost', 'sm')} w-full justify-start`}
                              aria-disabled={copyable ? undefined : 'true'}
                              onClick={() => openIn(target)}
                            >
                              {target.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </Disclosure>
                    {(!onReset || isDesktop) && !ownExport && (
                      <>
                        <ToolbarButton
                          icon="download"
                          variant="secondary"
                          onClick={download}
                          disabled={!exportable}
                          reason={exportReason}
                        >
                          Download
                        </ToolbarButton>
                        <ToolbarButton
                          icon="content_copy"
                          variant="secondary"
                          onClick={() => void copy()}
                          disabled={!copyable}
                          reason={copyReason}
                        >
                          {copyLabel}
                        </ToolbarButton>
                      </>
                    )}
                  </>
                )}
              </div>
              {preview.length < (state.output?.length ?? 0) && !view && !treeShown && (
                <p
                  className="border-b border-border bg-editor px-md py-xs text-body-sm text-on-surface-secondary"
                  data-partial-output
                >
                  This is the start of the result, which is very long. Copy and Download give you
                  all of it.
                </p>
              )}
              <div
                className={`relative grow overflow-hidden rounded-b-md ${editorHeight} ${stale ? 'grayscale' : ''}`}
                data-output-wrap
              >
                {idle && (
                  <div className="pointer-events-none absolute inset-0 z-[1] flex flex-col items-center justify-center gap-sm bg-editor p-lg text-center">
                    <span className="flex size-14 items-center justify-center rounded-full bg-primary-container text-on-primary-container">
                      <Icon name={config.processIcon ?? 'compress'} size={24} />
                    </span>
                    <p className="text-label-lg text-on-surface">{config.outputPlaceholder}</p>
                    <p className="text-body-sm text-on-surface-secondary">
                      Paste or open a file, or try a sample.
                    </p>
                    <button
                      type="button"
                      className={`${buttonClass('secondary', 'md')} pointer-events-auto`}
                      data-accent
                      onClick={() => loadText(config.sampleInput)}
                    >
                      <Icon name="description" size={16} />
                      Try a sample
                    </button>
                    <span className="pt-sm">
                      <NoUpload />
                    </span>
                  </div>
                )}
                {binaryOutputData ? (
                  <div
                    role="region"
                    aria-label={config.outputLabel}
                    data-binary-output
                    className="flex h-full flex-col justify-center gap-sm bg-editor p-lg text-on-editor"
                  >
                    {config.renderBinaryOutput?.(state.outputData) ?? (
                      <>
                        <p className="text-body-md">
                          Binary data, {formatBytes(binaryOutputData.length)}
                        </p>
                        <p className="text-body-sm text-on-surface-secondary">
                          The result is not text, so it is not shown here. Use Download to save it
                          as a file.
                        </p>
                      </>
                    )}
                  </div>
                ) : view ? (
                  <div
                    role="region"
                    // Scrolls when long, so it must be reachable by keyboard (Safari does not do this itself).
                    // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
                    tabIndex={0}
                    aria-label={view.regionLabel}
                    data-output-view
                    className="h-full overflow-auto bg-surface p-lg text-body-md text-on-surface"
                  >
                    {state.outputData === null ? (
                      idle ? null : (
                        <p className="text-body-sm text-on-surface-muted">
                          {config.outputPlaceholder}
                        </p>
                      )
                    ) : (
                      view.render(state.outputData, uploadedName, viewSettings)
                    )}
                  </div>
                ) : config.outputMode === 'report' ? (
                  <div
                    role="region"
                    // Scrolls when long, so it must be reachable by keyboard (Safari does not do this itself).
                    // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
                    tabIndex={0}
                    aria-label={config.outputLabel}
                    data-report-output
                    className="h-full overflow-y-auto p-md font-mono text-mono-sm leading-relaxed whitespace-pre-wrap text-on-editor"
                  >
                    {state.output ??
                      (state.status === 'invalid'
                        ? 'The input has an error. The message above shows where.'
                        : idle
                          ? ''
                          : config.outputPlaceholder)}
                  </div>
                ) : treeShown && state.output ? (
                  <div
                    role="region"
                    // Scrolls when long, so it must be reachable by keyboard.
                    // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
                    tabIndex={0}
                    aria-label="Result as a tree"
                    className="h-full overflow-auto p-md text-on-editor"
                  >
                    {config.outputTree?.(state.output)}
                  </div>
                ) : (
                  <CodeEditor
                    ref={editorOut}
                    label={config.outputLabel}
                    language={
                      config.outputLanguage ??
                      config.languageForOptions?.(optionValues) ??
                      config.language
                    }
                    readOnly
                    wrap={wrapOutput}
                    dark={dark}
                    placeholder={
                      state.status === 'invalid'
                        ? 'The input has an error. The message above shows where.'
                        : idle
                          ? ''
                          : config.outputPlaceholder
                    }
                    highlightMaxChars={limits.highlightMaxChars}
                    value={preview}
                  />
                )}
              </div>
            </div>
          </div>
          {hasPanel && (
            <OptionsPanel
              {...optionProps}
              fitEditors
              next={
                targets.length > 1 &&
                !ownExport &&
                state.output && (
                  <NextTools
                    title="Continue with this result in"
                    targets={targets}
                    disabled={!copyable}
                    onOpen={openIn}
                  />
                )
              }
              extra={
                view?.panel && (state.outputData ?? null) !== null
                  ? {
                      tab: view.panel.tab,
                      node: view.panel.render(state.outputData, viewSettings),
                    }
                  : undefined
              }
              onReset={() => {
                resetOptions();
                focusMainAction(); // the button goes away
              }}
            />
          )}
        </div>

        {/* A result turns the bar into a strip that is hard to miss (ADR-117). */}
        <div
          className={`flex flex-wrap items-center gap-x-lg gap-y-xs rounded-md border border-border px-md py-sm ${
            state.status === 'success' && !stale
              ? 'bg-success-container text-on-success-container'
              : 'bg-surface-secondary text-on-surface-secondary'
          }`}
          data-status-bar
        >
          <div role="status" aria-live="polite" aria-atomic="true">
            <span
              className={`inline-flex items-center gap-xs rounded-sm border px-sm py-xs text-label-lg ${badgeTones[badge.tone]}`}
              data-badge
            >
              <Icon name={badge.icon} size={14} />
              {badge.text}
            </span>
          </div>
          {processing && state.progress && state.progress.total > 0 && (
            <progress
              aria-label="Processing progress"
              className="h-2 w-32"
              value={state.progress.done}
              max={state.progress.total}
            />
          )}
          <dl
            className={`flex flex-wrap items-center gap-x-lg gap-y-xs font-mono text-mono-md tabular-nums ${statsClass}`}
            data-stats
          >
            {(binaryFile || state.stats) && (
              <div className="flex gap-xs">
                <dt>Input:</dt>
                <dd>
                  {renderBytes(
                    binaryFile ? binaryFile.bytes.length : (state.stats?.inputBytes ?? 0),
                  )}
                </dd>
              </div>
            )}
            {config.outputMode !== 'report' && !ownExport && (
              <>
                {state.stats?.outputBytes != null && (
                  <div className="flex gap-xs">
                    <dt>Output:</dt>
                    <dd>{renderBytes(state.stats.outputBytes)}</dd>
                  </div>
                )}
                {config.showSavings &&
                  state.stats?.savedBytes != null &&
                  state.stats.savedPercent != null && (
                    <div className="flex gap-xs">
                      <dt>{state.stats.savedBytes >= 0 ? 'Saved:' : 'Larger by:'}</dt>
                      <dd>
                        {renderBytes(Math.abs(state.stats.savedBytes))} (
                        {formatPercent(Math.abs(state.stats.savedPercent))})
                      </dd>
                    </div>
                  )}
              </>
            )}
            {state.stats && state.stats.durationMs >= 1000 && (
              <div className="flex gap-xs">
                <dt>Time:</dt>
                <dd>{formatDuration(state.stats.durationMs)}</dd>
              </div>
            )}
          </dl>
          {!state.isEmpty && (
            <span className={`font-mono text-mono-sm ${hasNextSteps ? '' : 'ml-auto'}`} data-cursor>
              Ln {cursor.line}, Col {cursor.column}
            </span>
          )}
          {hasNextSteps && (
            <NextSteps toolId={toolIdOf(config) ?? ''} targets={targets} onOpen={openIn} />
          )}
        </div>
      </div>

      <WorkspaceFooter dataHandlingHref={config.dataHandlingHref} />
    </section>
  );
}
