/**
 * Input editor plus an interactive tree (`template: 'tree'`), shared by JSON Viewer and XML Viewer
 * (ADR-054). The engine returns a packed tree of index arrays; the config says how to read a row.
 * Draws a bounded number of rows, with WAI-ARIA tree keyboard navigation and a filter.
 */
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import type { Diagnostic, Engine } from '../../workspace/contracts';
import { readAuto } from '../../workspace/auto-preference';
import { formatBytes } from '../../workspace/format';
import { createRunner, fromWebWorker } from '../../workspace/runner';
import { badgeTones, buttonClass } from '../../components/ui/variants';
import { checkFileSize, decodeUtf8 } from '../../workspace/files';
import { PROVISIONAL_LIMITS, type WorkspaceLimits } from '../../workspace/limits';
import { utf8ByteLength } from '../../workspace/utf8';
import { copyToClipboard, readClipboard } from '../../workspace/deliver';
import { AnimationHint } from './AnimationHint';
import { CodeEditor, type EditorHandle } from './CodeEditor';
import type { EditorLanguage } from './editor-languages';
import { useDarkMode, useHandover, useMediaQuery } from './hooks';
import { Icon } from './Icon';
import {
  Announcer,
  focusMainAction,
  type PanelId,
  PanelTabs,
  ResetButton,
  StateBadge,
  SplitSeparator,
  StaleBadge,
  ToolbarButton,
  WorkspaceFooter,
} from './parts';

const VISIBLE_STEP = 500;

/** What the workspace needs from any packed tree. Rows are numbered from 0; -1 means none. */
export interface PackedTree {
  rootId: number;
  nodeCount: number;
  maxDepthSeen: number;
  parentId: Int32Array;
  depth: Uint16Array;
  firstChild: Int32Array;
  nextSibling: Int32Array;
}

export interface TreeRow {
  label: string;
  value: string;
  kind: string;
  badge?: string | undefined;
}

export interface TreeCopyAction {
  label: string;
  /** Named in the confirmation: "Copied <what>." */
  what: string;
  /** `null` when this row has nothing to copy. Called only when the user copies. */
  text: () => string | null;
  disabled?: boolean;
}

export interface TreeWorkspaceConfig<T extends PackedTree> {
  limits: Partial<WorkspaceLimits> | undefined;
  autoPreferenceKey: string;
  /** Data format in labels, such as `JSON`. */
  format: string;
  language: EditorLanguage;
  processLabel: string;
  inputPlaceholder: string;
  outputPlaceholder: string;
  filterPlaceholder: string;
  accept: string;
  /** The input may be an animation, which has a tool of its own. */
  offersPlayer?: boolean;
  isTree: (value: unknown) => value is T;
  /** First top-level row. Its siblings are top-level rows too. */
  firstRow: (tree: T) => number;
  row: (tree: T, id: number) => TreeRow;
  /** `query` is trimmed and in lower case. */
  matches: (tree: T, id: number, query: string) => boolean;
  /** Address of the selected row, or `null` if it has none. */
  path: (tree: T, id: number) => string | null;
  pathLabel: string;
  noPathText?: string;
  copyActions: (tree: T, id: number) => readonly TreeCopyAction[];
}

interface FlatRow extends TreeRow {
  id: number;
  parentId: number;
  firstChild: number;
  depth: number;
  hasChildren: boolean;
  isExpanded: boolean;
}

const TREE_STATUS = {
  empty: 'Ready',
  dirty: 'Edited, tree not updated yet',
  processing: 'Building tree…',
  invalid: 'The input has an error',
  cancelled: 'Cancelled',
  failed: 'Failed',
} as const;

export function TreeWorkspace<T extends PackedTree>({
  name,
  sample,
  config,
  inlineEngine,
  createWorker,
}: {
  name: string;
  sample: string;
  config: TreeWorkspaceConfig<T>;
  inlineEngine: Engine<unknown>;
  createWorker: () => Worker;
}) {
  const limits: WorkspaceLimits = { ...PROVISIONAL_LIMITS, ...config.limits };
  const [session, setSession] = useState(0);
  const dark = useDarkMode();
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const editorRef = useRef<EditorHandle>(null);
  const treeRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [auto, setAuto] = useState(() => readAuto(config.autoPreferenceKey));
  const [inputLen, setInputLen] = useState(0);
  const [inputRev, setInputRev] = useState(0);
  const [treeRev, setTreeRev] = useState<number | null>(null);
  const [status, setStatus] = useState<
    'empty' | 'dirty' | 'processing' | 'success' | 'invalid' | 'cancelled' | 'failed'
  >('empty');
  const [tree, setTree] = useState<T | null>(null);
  const [diagnostics, setDiagnostics] = useState<Diagnostic[]>([]);
  const [failureMsg, setFailureMsg] = useState<string | null>(null);
  const [stats, setStats] = useState<{
    bytes: number;
    nodes: number;
    depth: number;
    ms: number;
  } | null>(null);

  const [expandedIds, setExpandedIds] = useState<Set<number>>(() => new Set());
  const [selectedId, setSelectedId] = useState<number>(0);
  const [search, setSearch] = useState('');
  const [visibleCap, setVisibleCap] = useState(VISIBLE_STEP);
  const [wrapInput, setWrapInput] = useState(false);
  const [expandedPane, setExpandedPane] = useState(false);
  const [split, setSplit] = useState(46);
  const [tab, setTab] = useState<PanelId>('input');
  const [cursor, setCursor] = useState({ line: 1, column: 1 });
  const [notice, setNotice] = useState<string | null>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const runIdRef = useRef(0);
  /** The newest revision, also for a run that a timer started before the next render. */
  const revisionRef = useRef(0);

  const runner = useMemo(
    () =>
      createRunner({
        workerThresholdBytes: limits.workerThresholdBytes,
        timeoutMs: limits.timeoutMs,
        inline: inlineEngine,
        createWorker: () => fromWebWorker(createWorker()),
      }),
    // The engine and the worker factory are fixed for a tool.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [limits.workerThresholdBytes, limits.timeoutMs],
  );

  useEffect(() => () => runner.dispose(), [runner]);
  useEffect(() => {
    gridRef.current?.style.setProperty('--cdt-split', `${split}%`);
  }, [split]);
  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(id);
  }, [notice]);

  useHandover({
    getTexts: () => [editorRef.current?.getText() ?? ''],
    receive: ({ texts, from }) => {
      if (!texts[0]) return;
      editorRef.current?.setText(texts[0]);
      if (from) setNotice(`Loaded the result of ${from}.`);
    },
    run: () => {
      runParse(true);
      focusMainAction();
    },
  });

  const stale =
    status !== 'empty' && status !== 'processing' && treeRev !== inputRev && tree !== null;

  function runParse(explicit = false) {
    window.clearTimeout(timerRef.current);
    const text = editorRef.current?.getText() ?? '';
    if (!text.trim()) {
      setStatus('empty');
      setTree(null);
      setDiagnostics([]);
      setStats(null);
      return;
    }
    const bytes = utf8ByteLength(text);
    if (bytes > limits.hardBytes) {
      setStatus('failed');
      setFailureMsg(
        `The input is ${formatBytes(bytes)}. This tool takes up to ${formatBytes(limits.hardBytes)}.`,
      );
      return;
    }
    const rev = revisionRef.current;
    const myRun = ++runIdRef.current;
    setStatus('processing');
    setFailureMsg(null);

    void runner
      .run(text, { format: 'packed-tree' }, { inputBytes: bytes, onProgress: () => undefined })
      .promise.then((outcome) => {
        if (myRun !== runIdRef.current) return;
        if (outcome.kind === 'cancelled') {
          setStatus('cancelled');
          return;
        }
        if (outcome.kind === 'failed') {
          setStatus('failed');
          setFailureMsg(outcome.message);
          return;
        }
        const res = outcome.result;
        setDiagnostics(res.diagnostics);
        if (!res.ok || !config.isTree(res.data)) {
          setStatus('invalid');
          setTree(null);
          return;
        }
        const packedTree = res.data;
        setTree(packedTree);
        setTreeRev(rev);
        setExpandedIds(new Set([packedTree.rootId]));
        setSelectedId(packedTree.rootId);
        setVisibleCap(VISIBLE_STEP);
        setStats({
          bytes,
          nodes: packedTree.nodeCount,
          depth: packedTree.maxDepthSeen,
          ms: outcome.durationMs,
        });
        setStatus('success');
        if (explicit && !isDesktop) setTab('output');
      });
  }

  function handleEdit(len: number, loaded: boolean) {
    setInputLen(len);
    revisionRef.current += 1;
    setInputRev(revisionRef.current);
    window.clearTimeout(timerRef.current);
    if (len === 0) {
      setStatus('empty');
      setTree(null);
      setDiagnostics([]);
      setStats(null);
      return;
    }
    setStatus('dirty');
    if (auto && (loaded || len <= limits.softBytes)) {
      timerRef.current = window.setTimeout(() => runParse(false), limits.debounceMs);
    }
  }

  const inputLabel = `Input ${config.format}`;
  const normalizedQuery = search.trim().toLowerCase();

  const flatRows = useMemo<FlatRow[]>(() => {
    if (!tree) return [];
    const { nodeCount, parentId, firstChild, nextSibling, depth } = tree;
    let visibleBySearch: Set<number> | null = null;
    if (normalizedQuery) {
      visibleBySearch = new Set<number>();
      for (let id = 0; id < nodeCount; id++) {
        if (config.matches(tree, id, normalizedQuery)) {
          let cur = id;
          while (cur >= 0 && !visibleBySearch.has(cur)) {
            visibleBySearch.add(cur);
            cur = parentId[cur] ?? -1;
          }
        }
      }
    }

    const rows: FlatRow[] = [];
    const stack: number[] = [];
    const pushSiblings = (first: number) => {
      const from = stack.length;
      for (let cid = first; cid >= 0; cid = nextSibling[cid] ?? -1) stack.push(cid);
      // Reverse in place so that the first sibling is taken first.
      for (let a = from, b = stack.length - 1; a < b; a++, b--) {
        const swap = stack[a] ?? 0;
        stack[a] = stack[b] ?? 0;
        stack[b] = swap;
      }
    };
    pushSiblings(config.firstRow(tree));
    while (stack.length > 0 && rows.length < visibleCap) {
      const id = stack.pop();
      if (id === undefined) break;
      if (visibleBySearch && !visibleBySearch.has(id)) continue;
      const fc = firstChild[id] ?? -1;
      const hasChildren = fc >= 0;
      const isExpanded = visibleBySearch ? hasChildren : expandedIds.has(id);
      rows.push({
        id,
        parentId: parentId[id] ?? -1,
        firstChild: fc,
        depth: depth[id] ?? 0,
        ...config.row(tree, id),
        hasChildren,
        isExpanded,
      });
      if (hasChildren && isExpanded) pushSiblings(fc);
    }
    return rows;
    // The config of a tool never changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tree, expandedIds, normalizedQuery, visibleCap]);

  const selectedNode = useMemo(() => {
    if (!tree || tree.nodeCount === 0) return undefined;
    const id = selectedId >= 0 && selectedId < tree.nodeCount ? selectedId : tree.rootId;
    return { id, path: config.path(tree, id), copyActions: config.copyActions(tree, id) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tree, selectedId]);
  // One row must always be reachable with Tab, also when the selected row is filtered out or collapsed.
  const tabStopId = flatRows.some((r) => r.id === selectedNode?.id)
    ? selectedNode?.id
    : flatRows[0]?.id;
  const noMatches = tree !== null && flatRows.length === 0;
  const firstError = diagnostics.find((d) => d.severity === 'error');
  const warnings = diagnostics.filter((d) => d.severity !== 'error');

  function toggleExpand(id: number) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function expandLevel() {
    if (!tree) return;
    const next = new Set(expandedIds);
    for (const id of [...expandedIds]) {
      let cid = tree.firstChild[id] ?? -1;
      while (cid >= 0) {
        next.add(cid);
        cid = tree.nextSibling[cid] ?? -1;
      }
      if (next.size > VISIBLE_STEP) break;
    }
    setExpandedIds(next);
  }

  function selectAndFocus(id: number) {
    setSelectedId(id);
    window.requestAnimationFrame(() => {
      treeRef.current?.querySelector<HTMLElement>(`[data-node-id="${id}"]`)?.focus();
    });
  }

  function handleTreeKey(e: KeyboardEvent<HTMLDivElement>, idx: number, row: FlatRow) {
    if (e.key === 'ArrowDown' && idx + 1 < flatRows.length) {
      e.preventDefault();
      const nextId = flatRows[idx + 1]?.id;
      if (nextId !== undefined) selectAndFocus(nextId);
    } else if (e.key === 'ArrowUp' && idx > 0) {
      e.preventDefault();
      const prevId = flatRows[idx - 1]?.id;
      if (prevId !== undefined) selectAndFocus(prevId);
    } else if (e.key === 'ArrowRight' && row.hasChildren) {
      e.preventDefault();
      if (!row.isExpanded) toggleExpand(row.id);
      else if (row.firstChild >= 0) selectAndFocus(row.firstChild);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (row.hasChildren && row.isExpanded) toggleExpand(row.id);
      else if (row.parentId >= 0) selectAndFocus(row.parentId);
    } else if (e.key === 'Home' && flatRows[0]) {
      e.preventDefault();
      selectAndFocus(flatRows[0].id);
    } else if (e.key === 'End' && flatRows.length > 0) {
      e.preventDefault();
      const last = flatRows[flatRows.length - 1];
      if (last) selectAndFocus(last.id);
    }
  }

  async function paste() {
    try {
      const text = await readClipboard();
      if (text) editorRef.current?.setText(text);
      else setNotice('The clipboard is empty.');
    } catch {
      setNotice(
        'The browser blocked clipboard access. Click in the editor and press Ctrl/⌘+V instead.',
      );
    }
  }

  async function copyText(text: string, label: string) {
    try {
      await copyToClipboard(text);
      setNotice(`Copied ${label}.`);
    } catch {
      setNotice('The browser blocked copying.');
    }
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
          aria-label="Processing"
          className="flex flex-wrap items-center gap-sm rounded-md border border-border bg-surface-secondary p-sm"
        >
          <button
            type="button"
            className={buttonClass('primary', 'md')}
            aria-disabled={inputLen === 0 || status === 'processing' ? 'true' : undefined}
            onClick={() => inputLen > 0 && status !== 'processing' && runParse(true)}
            data-action="process"
          >
            <Icon name="account_tree" size={18} />
            {status === 'processing' ? 'Building tree…' : config.processLabel}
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
                setAuto(e.target.checked);
                try {
                  localStorage.setItem(config.autoPreferenceKey, String(e.target.checked));
                } catch {
                  /* ignore storage restrictions */
                }
              }}
            />
            <span>Update as you type</span>
          </label>
          <ResetButton
            onClick={() => {
              runner.cancel();
              setTree(null);
              setDiagnostics([]);
              setStats(null);
              setStatus('empty');
              setSearch('');
              setSession((s) => s + 1);
              focusMainAction();
            }}
          />
        </div>

        <div
          role="status"
          className={
            notice
              ? 'rounded-md border border-border bg-surface-secondary px-md py-sm text-body-sm'
              : 'sr-only'
          }
        >
          {notice}
        </div>

        <Announcer message={firstError || failureMsg ? '' : (warnings[0]?.message ?? '')} />
        {(firstError || failureMsg || warnings.length > 0) && (
          <div
            role={firstError || failureMsg ? 'alert' : undefined}
            className={`flex flex-wrap items-center justify-between gap-sm rounded-md border px-md py-sm text-body-sm ${firstError || failureMsg ? badgeTones.error : badgeTones.warning}`}
          >
            <span>
              {firstError
                ? `Error at line ${firstError.line}, column ${firstError.column}: ${firstError.message}`
                : (failureMsg ?? warnings[0]?.message)}
            </span>
            {firstError && (
              <button
                type="button"
                className={buttonClass('secondary', 'sm')}
                onClick={() => {
                  setTab('input');
                  window.requestAnimationFrame(() => editorRef.current?.jumpTo(firstError.offset));
                }}
              >
                Jump to line {firstError.line}, col {firstError.column}
              </button>
            )}
          </div>
        )}

        {config.offersPlayer && (
          <AnimationHint
            toolName={name}
            revision={status === 'success' ? treeRev : null}
            getText={() => editorRef.current?.getText() ?? ''}
          />
        )}

        <PanelTabs
          active={tab}
          onChange={setTab}
          inputLabel={inputLabel}
          outputLabel={`${config.format} Tree`}
        />

        <div
          ref={gridRef}
          className="grid grid-cols-1 gap-md lg:grid-cols-[minmax(0,var(--cdt-split,46%))_8px_minmax(0,1fr)] lg:gap-0"
          data-workspace-grid
        >
          <div
            {...(!isDesktop
              ? { role: 'tabpanel', id: 'ws-panel-input', 'aria-labelledby': 'ws-tab-input' }
              : {})}
            className={`@container flex min-w-0 flex-col rounded-md border border-border bg-editor ${tab === 'input' ? '' : 'max-lg:hidden'}`}
            data-panel="input"
          >
            <div className="flex flex-wrap items-center gap-xs rounded-t-md border-b border-border bg-surface-secondary px-sm py-xs">
              <span className="mr-auto text-label-md text-on-surface max-lg:hidden">
                {inputLabel}
              </span>
              <input
                ref={fileRef}
                type="file"
                aria-label={`Upload ${config.format} file`}
                accept={config.accept}
                className="sr-only"
                tabIndex={-1}
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (!f) return;
                  const big = checkFileSize(f.size, limits.hardBytes);
                  if (big) return setFailureMsg(big.message);
                  const decoded = decodeUtf8(new Uint8Array(await f.arrayBuffer()));
                  if (!decoded.ok) return setFailureMsg(decoded.message);
                  editorRef.current?.setText(decoded.text);
                  setTab('input');
                }}
              />
              <ToolbarButton icon="content_paste" onClick={() => void paste()}>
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
                compact
                icon="delete"
                onClick={() => editorRef.current?.setText('')}
              >
                Clear
              </ToolbarButton>
              <ToolbarButton
                compact
                icon="wrap_text"
                pressed={wrapInput}
                onClick={() => setWrapInput((w) => !w)}
              >
                Wrap
              </ToolbarButton>
            </div>
            <div className={expandedPane ? 'h-[min(85dvh,1000px)]' : 'cdt-editor-h'}>
              <CodeEditor
                ref={editorRef}
                errorOffset={firstError?.offset}
                label={inputLabel}
                language={config.language}
                wrap={wrapInput}
                dark={dark}
                placeholder={config.inputPlaceholder}
                highlightMaxChars={limits.highlightMaxChars}
                onChange={(info) => handleEdit(info.length, info.loaded)}
                onCursor={setCursor}
                onSubmit={() => runParse(true)}
              />
            </div>
          </div>

          <SplitSeparator value={split} onChange={setSplit} containerRef={gridRef} />

          <div
            {...(!isDesktop
              ? { role: 'tabpanel', id: 'ws-panel-output', 'aria-labelledby': 'ws-tab-output' }
              : {})}
            className={`@container flex min-w-0 flex-col rounded-md border border-border bg-editor ${tab === 'output' ? '' : 'max-lg:hidden'} ${stale ? 'grayscale' : ''}`}
            data-panel="output"
          >
            <div className="flex flex-wrap items-center gap-xs rounded-t-md border-b border-border bg-surface-secondary px-sm py-xs">
              <input
                type="search"
                aria-label={`Filter ${config.format} tree`}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={config.filterPlaceholder}
                className="h-control min-w-[160px] flex-1 rounded-base border border-border-input bg-surface px-sm text-body-sm text-on-surface"
              />
              {stale && <StaleBadge />}
              <ToolbarButton icon="arrow_forward" onClick={expandLevel} disabled={!tree}>
                Open one level
              </ToolbarButton>
              <ToolbarButton
                icon="keyboard_arrow_down"
                onClick={() => tree && setExpandedIds(new Set([tree.rootId]))}
                disabled={!tree}
              >
                Close all
              </ToolbarButton>
              <ToolbarButton
                icon={expandedPane ? 'fullscreen_exit' : 'fullscreen'}
                pressed={expandedPane}
                onClick={() => setExpandedPane((x) => !x)}
              >
                {expandedPane ? 'Shrink' : 'Enlarge'}
              </ToolbarButton>
            </div>

            <div
              className={`flex flex-col overflow-hidden rounded-b-md ${expandedPane ? 'h-[min(85dvh,1000px)]' : 'cdt-editor-h'}`}
            >
              {tree ? (
                <>
                  <div
                    ref={treeRef}
                    role="tree"
                    aria-label={`${config.format} structure tree`}
                    className="flex-1 overflow-y-auto p-sm font-mono text-mono-sm text-on-editor"
                    data-tree
                  >
                    {flatRows.map((row, idx) => {
                      const isSel = selectedNode?.id === row.id;
                      return (
                        <div
                          key={row.id}
                          data-node-id={row.id}
                          role="treeitem"
                          aria-level={row.depth + 1}
                          aria-selected={isSel}
                          aria-expanded={row.hasChildren ? row.isExpanded : undefined}
                          tabIndex={row.id === tabStopId ? 0 : -1}
                          onClick={() => {
                            setSelectedId(row.id);
                            if (row.hasChildren) toggleExpand(row.id);
                          }}
                          onKeyDown={(e) => handleTreeKey(e, idx, row)}
                          className={`flex cursor-pointer min-h-6 items-center gap-xs rounded-sm px-xs py-0.5 ${isSel ? 'bg-primary-container text-on-primary-container' : 'hover:bg-surface-secondary'}`}
                        >
                          <span
                            className={`shrink-0 whitespace-pre select-none ${isSel ? 'text-on-primary-container' : 'text-on-surface-secondary'}`}
                          >
                            {'  '.repeat(row.depth)}
                            {row.hasChildren ? (row.isExpanded ? '▾ ' : '▸ ') : '· '}
                          </span>
                          <span
                            className={`font-semibold ${row.label.length <= 24 ? 'whitespace-nowrap' : ''} ${isSel ? 'text-on-primary-container' : 'text-primary'}`}
                          >
                            {row.label}
                          </span>
                          {row.badge && (
                            <span
                              className={`rounded-sm border px-1 text-label-sm ${badgeTones.warning}`}
                            >
                              {row.badge}
                            </span>
                          )}
                          <span
                            className={
                              isSel ? 'text-on-primary-container' : 'text-on-surface-secondary'
                            }
                          >
                            :
                          </span>
                          <span
                            className={`truncate ${isSel ? 'text-on-primary-container' : 'text-on-editor'}`}
                          >
                            {row.value}
                          </span>
                          <span
                            className={`ml-auto shrink-0 text-label-sm ${isSel ? 'text-on-primary-container' : 'text-on-surface-secondary'}`}
                          >
                            {row.kind}
                          </span>
                        </div>
                      );
                    })}
                    {tree.nodeCount > flatRows.length && flatRows.length >= visibleCap && (
                      <div className="flex items-center justify-between border-t border-border p-sm text-body-sm">
                        <span>
                          Showing {flatRows.length.toLocaleString('en-US')} of{' '}
                          {tree.nodeCount.toLocaleString('en-US')} nodes
                        </span>
                        <button
                          type="button"
                          className={buttonClass('secondary', 'sm')}
                          onClick={() => setVisibleCap((c) => c + VISIBLE_STEP)}
                        >
                          Load {VISIBLE_STEP} more
                        </button>
                      </div>
                    )}
                  </div>
                  {selectedNode && (
                    <div
                      className="flex flex-wrap items-center gap-sm border-t border-border bg-surface-secondary px-md py-xs text-mono-sm"
                      data-node-inspector
                    >
                      <span className="font-mono text-on-surface-secondary">
                        {config.pathLabel}:{' '}
                        <strong className="break-all text-on-surface">
                          {selectedNode.path ?? config.noPathText}
                        </strong>
                      </span>
                      {selectedNode.copyActions.map((action) => (
                        <button
                          key={action.label}
                          type="button"
                          className={buttonClass('secondary', 'sm')}
                          aria-disabled={action.disabled ? 'true' : undefined}
                          onClick={() => {
                            const text = action.disabled ? null : action.text();
                            if (text !== null) void copyText(text, action.what);
                          }}
                        >
                          {action.label}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <p className="p-md text-body-md text-on-surface-muted">
                  {config.outputPlaceholder}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-lg rounded-md border border-border bg-surface-secondary px-md py-sm font-mono text-mono-sm text-on-surface-secondary">
          <span role="status">
            <StateBadge
              status={status}
              text={
                status === 'success'
                  ? noMatches
                    ? 'Nothing matches the filter'
                    : `Valid ${config.format}`
                  : TREE_STATUS[status]
              }
            />
          </span>
          {stats && (
            <span>
              {formatBytes(stats.bytes)} · {stats.nodes.toLocaleString('en-US')} nodes ·{' '}
              {stats.depth.toLocaleString('en-US')} levels
            </span>
          )}
          {status !== 'empty' && (
            <span className="ml-auto">
              Ln {cursor.line}, Col {cursor.column}
            </span>
          )}
        </div>
      </div>

      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
