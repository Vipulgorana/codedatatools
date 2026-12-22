import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import viewerTool from '../../registry/tools/json-viewer';
import {
  engine,
  getPackedJson,
  getPackedKeyLabel,
  getPackedKind,
  getPackedPath,
  getPackedValueText,
  type PackedViewerTree,
  type ViewerNodeKind,
} from '../../engines/json-viewer';
import type { Diagnostic, Engine } from '../../workspace/contracts';
import { formatBytes, formatDuration } from '../../workspace/format';
import { createRunner, fromWebWorker } from '../../workspace/runner';
import { badgeTones, buttonClass } from '../../components/ui/variants';
import { checkFileSize, decodeUtf8 } from '../../workspace/files';
import { PROVISIONAL_LIMITS, type WorkspaceLimits } from '../../workspace/limits';
import { utf8ByteLength } from '../../workspace/utf8';
import { CodeEditor, type EditorHandle } from './CodeEditor';
import { useDarkMode, useMediaQuery } from './hooks';
import { Icon } from './Icon';
import {
  Announcer,
  focusMainAction,
  PanelTabs,
  SplitSeparator,
  ToolbarButton,
  WorkspaceFooter,
  type PanelId,
} from './parts';

const VISIBLE_STEP = 500;
const AUTO_KEY = 'cdt:ws:json-viewer';

interface FlatRow {
  id: number;
  parentId: number;
  firstChild: number;
  depth: number;
  keyLabel: string;
  kind: ViewerNodeKind;
  valueText: string;
  isDuplicateKey: boolean;
  hasChildren: boolean;
  isExpanded: boolean;
}

function isPackedViewerTree(value: unknown): value is PackedViewerTree {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v['rootId'] === 'number' &&
    typeof v['nodeCount'] === 'number' &&
    v['parentId'] instanceof Int32Array &&
    v['firstChild'] instanceof Int32Array
  );
}

/**
 * Interactive lossless JSON Tree Viewer island (`template: 'tree'`).
 * Reuses CodeEditor, worker runner, strict CSP styling and keyboard/axe patterns while rendering
 * bounded DOM rows with WAI-ARIA tree keyboard navigation, search filter, and JSONPath copying.
 */
export function JsonViewer({ name, sample }: { name: string; sample: string; slug: string }) {
  const limits: WorkspaceLimits = { ...PROVISIONAL_LIMITS, ...viewerTool.limits };
  const [session, setSession] = useState(0);
  const dark = useDarkMode();
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const editorRef = useRef<EditorHandle>(null);
  const treeRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [auto, setAuto] = useState<boolean>(() => {
    try {
      return localStorage.getItem(AUTO_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [inputLen, setInputLen] = useState(0);
  const [inputRev, setInputRev] = useState(0);
  const [treeRev, setTreeRev] = useState<number | null>(null);
  const [status, setStatus] = useState<
    'empty' | 'dirty' | 'processing' | 'success' | 'invalid' | 'cancelled' | 'failed'
  >('empty');
  const [tree, setTree] = useState<PackedViewerTree | null>(null);
  const [diagnostics, setDiagnostics] = useState<Diagnostic[]>([]);
  const [failureMsg, setFailureMsg] = useState<string | null>(null);
  const [stats, setStats] = useState<{
    bytes: number;
    nodes: number;
    depth: number;
    ms: number;
  } | null>(null);

  const [expandedIds, setExpandedIds] = useState<Set<number>>(() => new Set([0]));
  const [selectedId, setSelectedId] = useState<number>(0);
  const [search, setSearch] = useState('');
  const [visibleCap, setVisibleCap] = useState(VISIBLE_STEP);
  const [wrapInput, setWrapInput] = useState(false);
  const [expandedPane, setExpandedPane] = useState(false);
  const [split, setSplit] = useState(46);
  const [tab, setTab] = useState<PanelId>('input');
  const [cursor, setCursor] = useState({ line: 1, column: 1 });
  const [history, setHistory] = useState({ canUndo: false, canRedo: false });
  const [notice, setNotice] = useState<string | null>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const runIdRef = useRef(0);

  const runner = useMemo(
    () =>
      createRunner({
        workerThresholdBytes: limits.workerThresholdBytes,
        timeoutMs: limits.timeoutMs,
        inline: engine as Engine<unknown>,
        createWorker: () =>
          fromWebWorker(
            new Worker(new URL('../../engines/json-viewer/worker.ts', import.meta.url), {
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
    const id = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(id);
  }, [notice]);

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
        `The input is ${formatBytes(bytes)}; the limit is ${formatBytes(limits.hardBytes)}.`,
      );
      return;
    }
    const rev = inputRev;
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
        if (!res.ok || !isPackedViewerTree(res.data)) {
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

  function handleEdit(len: number) {
    setInputLen(len);
    const nextRev = inputRev + 1;
    setInputRev(nextRev);
    window.clearTimeout(timerRef.current);
    if (len === 0) {
      setStatus('empty');
      setTree(null);
      setDiagnostics([]);
      setStats(null);
      return;
    }
    setStatus('dirty');
    if (auto && len <= limits.softBytes) {
      timerRef.current = window.setTimeout(() => runParse(false), limits.debounceMs);
    }
  }

  const normalizedQuery = search.trim().toLowerCase();

  const flatRows = useMemo<FlatRow[]>(() => {
    if (!tree) return [];
    const { nodeCount, rootId, parentId, firstChild, nextSibling, depth, duplicate } = tree;
    let visibleBySearch: Set<number> | null = null;
    if (normalizedQuery) {
      visibleBySearch = new Set<number>();
      for (let id = 0; id < nodeCount; id++) {
        const keyLower = getPackedKeyLabel(tree, id).toLowerCase();
        const valLower = getPackedValueText(tree, id).toLowerCase();
        const hit =
          keyLower.includes(normalizedQuery) ||
          valLower.includes(normalizedQuery) ||
          getPackedPath(tree, id).toLowerCase().includes(normalizedQuery);
        if (hit) {
          let cur = id;
          while (cur >= 0 && !visibleBySearch.has(cur)) {
            visibleBySearch.add(cur);
            cur = parentId[cur] ?? -1;
          }
        }
      }
    }

    const rows: FlatRow[] = [];
    const stack: number[] = [rootId];
    const tmpChildren: number[] = [];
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
        keyLabel: getPackedKeyLabel(tree, id),
        kind: getPackedKind(tree, id),
        valueText: getPackedValueText(tree, id),
        isDuplicateKey: (duplicate[id] ?? 0) === 1,
        hasChildren,
        isExpanded,
      });
      if (hasChildren && isExpanded) {
        tmpChildren.length = 0;
        let cid = fc;
        while (cid >= 0) {
          tmpChildren.push(cid);
          cid = nextSibling[cid] ?? -1;
        }
        for (let i = tmpChildren.length - 1; i >= 0; i--) {
          const nextId = tmpChildren[i];
          if (nextId !== undefined) stack.push(nextId);
        }
      }
    }
    return rows;
  }, [tree, expandedIds, normalizedQuery, visibleCap]);

  const selectedNode = useMemo(() => {
    if (!tree || tree.nodeCount === 0) return undefined;
    const id = selectedId >= 0 && selectedId < tree.nodeCount ? selectedId : tree.rootId;
    return {
      id,
      path: getPackedPath(tree, id),
    };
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

  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setNotice(`Copied ${label}.`);
    } catch {
      setNotice('Clipboard access blocked.');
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
          {status === 'processing' ? 'Building tree…' : 'View JSON Tree'}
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
          <span>Auto-process on input</span>
        </label>
        <button
          type="button"
          className={`${buttonClass('secondary', 'sm')} ml-auto`}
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
        >
          <Icon name="undo" size={16} />
          Reset session
        </button>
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

      <PanelTabs active={tab} onChange={setTab} inputLabel="Input JSON" outputLabel="JSON Tree" />

      <div
        ref={gridRef}
        className="grid grid-cols-1 gap-md lg:grid-cols-[minmax(0,var(--cdt-split,46%))_8px_minmax(0,1fr)] lg:gap-0"
        data-workspace-grid
      >
        <div
          {...(!isDesktop
            ? { role: 'tabpanel', id: 'ws-panel-input', 'aria-labelledby': 'ws-tab-input' }
            : {})}
          className={`flex min-w-0 flex-col rounded-md border border-border bg-editor ${tab === 'input' ? '' : 'max-lg:hidden'}`}
          data-panel="input"
        >
          <div className="flex flex-wrap items-center gap-xs rounded-t-md border-b border-border bg-surface-secondary px-sm py-xs">
            <span className="mr-auto text-label-md text-on-surface max-lg:hidden">Input JSON</span>
            <input
              ref={fileRef}
              type="file"
              aria-label="Upload JSON file"
              accept=".json,application/json,text/plain"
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
            <ToolbarButton icon="upload" onClick={() => fileRef.current?.click()}>
              Upload
            </ToolbarButton>
            <ToolbarButton icon="description" onClick={() => editorRef.current?.setText(sample)}>
              Sample
            </ToolbarButton>
            <ToolbarButton icon="delete" onClick={() => editorRef.current?.setText('')}>
              Clear
            </ToolbarButton>
            <ToolbarButton
              icon="wrap_text"
              pressed={wrapInput}
              onClick={() => setWrapInput((w) => !w)}
            >
              Wrap
            </ToolbarButton>
          </div>
          <div className={expandedPane ? 'h-[min(85dvh,1000px)]' : 'h-[min(52dvh,460px)]'}>
            <CodeEditor
              ref={editorRef}
              errorOffset={firstError?.offset}
              label="Input JSON"
              language="json"
              wrap={wrapInput}
              dark={dark}
              placeholder="Paste JSON here to inspect its collapsible tree structure…"
              highlightMaxChars={limits.highlightMaxChars}
              onChange={(info) => handleEdit(info.length)}
              onCursor={setCursor}
              onHistory={setHistory}
              onSubmit={() => runParse(true)}
            />
          </div>
        </div>

        <SplitSeparator value={split} onChange={setSplit} containerRef={gridRef} />

        <div
          {...(!isDesktop
            ? { role: 'tabpanel', id: 'ws-panel-output', 'aria-labelledby': 'ws-tab-output' }
            : {})}
          className={`flex min-w-0 flex-col rounded-md border border-border bg-editor ${tab === 'output' ? '' : 'max-lg:hidden'} ${stale ? 'grayscale' : ''}`}
          data-panel="output"
        >
          <div className="flex flex-wrap items-center gap-xs rounded-t-md border-b border-border bg-surface-secondary px-sm py-xs">
            <input
              type="search"
              aria-label="Filter JSON tree"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter key, value, or path…"
              className="h-8 min-w-[160px] flex-1 rounded-base border border-border-input bg-surface px-sm text-body-sm text-on-surface"
            />
            <ToolbarButton icon="arrow_forward" onClick={expandLevel} disabled={!tree}>
              Expand level
            </ToolbarButton>
            <ToolbarButton
              icon="keyboard_arrow_down"
              onClick={() => tree && setExpandedIds(new Set([tree.rootId]))}
              disabled={!tree}
            >
              Collapse
            </ToolbarButton>
            <ToolbarButton
              icon={expandedPane ? 'fullscreen_exit' : 'fullscreen'}
              pressed={expandedPane}
              onClick={() => setExpandedPane((x) => !x)}
            >
              {expandedPane ? 'Shrink' : 'Expand'}
            </ToolbarButton>
          </div>

          <div
            className={`flex flex-col overflow-hidden rounded-b-md ${expandedPane ? 'h-[min(85dvh,1000px)]' : 'h-[min(52dvh,460px)]'}`}
          >
            {tree ? (
              <>
                <div
                  ref={treeRef}
                  role="tree"
                  aria-label="JSON structure tree"
                  className="flex-1 overflow-y-auto p-sm font-mono text-mono-sm text-on-editor"
                  data-json-tree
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
                          className={`font-semibold ${isSel ? 'text-on-primary-container' : 'text-primary'}`}
                        >
                          {row.keyLabel}
                        </span>
                        {row.isDuplicateKey && (
                          <span
                            className={`rounded-sm border px-1 text-label-sm ${badgeTones.warning}`}
                          >
                            duplicate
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
                          {row.valueText}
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
                      Path: <strong className="text-on-surface">{selectedNode.path}</strong>
                    </span>
                    <button
                      type="button"
                      className={buttonClass('secondary', 'sm')}
                      onClick={() => void copyText(selectedNode.path, `path ${selectedNode.path}`)}
                    >
                      Copy path
                    </button>
                    <button
                      type="button"
                      className={buttonClass('secondary', 'sm')}
                      onClick={() =>
                        tree && void copyText(getPackedJson(tree, selectedNode.id), 'node value')
                      }
                    >
                      Copy value
                    </button>
                  </div>
                )}
              </>
            ) : (
              <p className="p-md text-body-md text-on-surface-muted">
                Click View JSON Tree to explore keys, values, and JSONPath addresses interactively.
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-lg rounded-md border border-border bg-surface-secondary px-md py-sm font-mono text-mono-sm text-on-surface-secondary">
        <span role="status">
          Status:{' '}
          {status === 'success' ? (noMatches ? 'No match for this filter' : 'Tree ready') : status}
        </span>
        {stats && (
          <span>
            Input: {formatBytes(stats.bytes)} · Nodes: {stats.nodes.toLocaleString('en-US')} · Max
            depth: {stats.depth.toLocaleString('en-US')} · Time: {formatDuration(stats.ms)}
          </span>
        )}
        <span className="ml-auto">
          Ln {cursor.line}, Col {cursor.column} · Undo: {history.canUndo ? 'ready' : 'none'}
        </span>
      </div>

      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
