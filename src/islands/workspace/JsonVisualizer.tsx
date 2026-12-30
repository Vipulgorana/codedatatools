import { useLayoutEffect, useRef, useState } from 'react';
import { engine, type GraphResult } from '../../engines/json-graph';
import definition from '../../registry/tools/json-visualizer';
import { buttonClass } from '../../components/ui/variants';
import { FigureActions, FigureCanvas } from './FigureView';
import { Icon } from './Icon';
import { ToolbarButton } from './parts';
import { ToolWorkspace, type ViewSettings, type WorkspaceConfig } from './ToolWorkspace';

const STEPS = [0.1, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3];

function GraphView({ data, settings }: { data: GraphResult; settings: ViewSettings }) {
  const frame = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const toggled = (settings.values.toggled as readonly string[] | undefined) ?? [];
  const width = Number(data.tree.attrs.width);
  const height = Number(data.tree.attrs.height);
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const dragged = useRef(false);
  /** Where a pressed row was on the screen, so that it stays there when the drawing changes. */
  const keep = useRef<{ path: string; top: number; left: number } | null>(null);

  // A drawing that is a little too large for the frame is shown whole, as long as it stays readable.
  useLayoutEffect(() => {
    const el = frame.current;
    // On a phone the drawing keeps its size and is moved with a finger.
    if (el && el.clientWidth >= 640)
      setZoom(
        Math.max(0.6, Math.min(1, (el.clientWidth - 4) / width, (el.clientHeight - 4) / height)),
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, not while the visitor works
  }, []);

  const rowOf = (path: string) =>
    [...(frame.current?.querySelectorAll('[data-path]') ?? [])].find(
      (el) => el.getAttribute('data-path') === path,
    );

  useLayoutEffect(() => {
    const el = frame.current;
    const kept = keep.current;
    keep.current = null;
    if (!el || !kept) return;
    const row = rowOf(kept.path);
    if (!row) return;
    const now = row.getBoundingClientRect();
    el.scrollTop += now.top - kept.top;
    el.scrollLeft += now.left - kept.left;
    if (row instanceof SVGElement) row.focus({ preventScroll: true });
  }, [data]);

  const fit = () => {
    const el = frame.current;
    if (el)
      setZoom(
        Math.max(0.05, Math.min(1, (el.clientWidth - 4) / width, (el.clientHeight - 4) / height)),
      );
  };
  const press = (path: string) => {
    if (dragged.current) return; // the mouse was let go after moving the drawing
    const row = rowOf(path)?.getBoundingClientRect();
    if (row) keep.current = { path, top: row.top, left: row.left };
    settings.change({
      toggled: toggled.includes(path) ? toggled.filter((p) => p !== path) : [...toggled, path],
    });
  };

  return (
    <div className="flex h-full min-h-[26rem] flex-col lg:min-h-0 gap-md">
      <div className="flex flex-wrap items-center gap-sm">
        <span className="mr-auto text-body-md text-on-surface" data-graph-info>
          {data.boxes.toLocaleString('en-US')} of {data.total.toLocaleString('en-US')} boxes open
        </span>
        {toggled.length > 0 && (
          <ToolbarButton icon="restart_alt" onClick={() => settings.change({ toggled: [] })}>
            Reset boxes
          </ToolbarButton>
        )}
        <FigureActions figure={data} ready={!settings.stale} menu />
      </div>
      <div className="relative flex min-h-0 flex-1 flex-col">
        <input
          type="search"
          aria-label="Find a name or value"
          placeholder="Find a name or value"
          className="cdt-float top-sm left-sm w-56 max-w-[calc(100%-1rem)] px-md text-body-sm"
          value={String(settings.values.find ?? '')}
          onChange={(e) => settings.change({ find: e.target.value })}
        />
        <div className="cdt-float right-md bottom-md gap-xs px-xs" role="group" aria-label="View">
          <button
            type="button"
            className={buttonClass('ghost', 'sm')}
            aria-label="Smaller"
            onClick={() => setZoom(STEPS.findLast((z) => z < zoom * 0.99) ?? zoom)}
          >
            <Icon name="zoom_out" size={18} />
          </button>
          <span className="sr-only" role="status">
            {zoom !== 1 && `Zoom ${String(Math.round(zoom * 100))}%`}
          </span>
          <span className="font-mono text-mono-sm tabular-nums">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            className={buttonClass('ghost', 'sm')}
            aria-label="Larger"
            onClick={() => setZoom(STEPS.find((z) => z > zoom * 1.01) ?? zoom)}
          >
            <Icon name="zoom_in" size={18} />
          </button>
          <button type="button" className={buttonClass('ghost', 'sm')} onClick={fit}>
            Fit
          </button>
        </div>
        {/* Dragging with a mouse only adds to scrolling, which works with keys, wheel and fingers. */}
        <div
          ref={frame}
          role="region"
          aria-label="Diagram"
          // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
          tabIndex={0}
          className="cdt-dots relative min-h-0 flex-1 cursor-grab overflow-auto rounded-lg border border-border-strong pt-14 pb-14 active:cursor-grabbing"
          onPointerDown={(e) => {
            if (e.pointerType !== 'mouse' || e.button !== 0) return;
            const el = e.currentTarget;
            dragged.current = false;
            drag.current = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop };
          }}
          onPointerMove={(e) => {
            const from = drag.current;
            if (!from) return;
            if (e.buttons === 0) {
              drag.current = null;
              return;
            }
            if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > 4) dragged.current = true;
            e.currentTarget.scrollLeft = from.left - (e.clientX - from.x);
            e.currentTarget.scrollTop = from.top - (e.clientY - from.y);
          }}
          onPointerUp={() => {
            drag.current = null;
          }}
          data-graph
        >
          <FigureCanvas
            figure={data}
            zoom={zoom}
            onPress={press}
            label="Your data as boxes and lines. The buttons open and close a box."
          />
        </div>
      </div>
    </div>
  );
}

export function JsonVisualizer({ name, sample }: { name: string; sample: string }) {
  const [session, setSession] = useState(0);
  const config: WorkspaceConfig = {
    toolName: name,
    limits: definition.limits,
    sampleInput: sample,
    dataHandlingHref: '#limits-and-resource-protection',
    autoPreferenceKey: 'cdt:ws:json-visualizer',
    inputLabel: 'Data',
    outputLabel: 'Diagram',
    language: 'plain',
    split: 34,
    tall: true,
    hideableInput: true,
    outputView: {
      label: 'Diagram',
      textLabel: 'Summary',
      regionLabel: 'Diagram and downloads',
      ownExport: true,
      render: (data, _, settings) => <GraphView data={data as GraphResult} settings={settings} />,
    },
    processLabel: 'Draw diagram',
    processIcon: 'schema',
    validLabel: 'Diagram drawn',
    invalidLabel: 'Not drawn',
    downloadName: 'json-diagram.txt',
    downloadMime: 'text/plain;charset=utf-8',
    accept: '.json,.jsonl,.ndjson,.yaml,.yml,.xml,.csv,.txt,application/json',
    inputPlaceholder: 'Paste JSON, YAML, XML or CSV, or drop a file',
    outputPlaceholder: 'The diagram will appear here.',
    options: [
      {
        type: 'select',
        id: 'format',
        label: 'Input',
        default: 'auto',
        choices: [
          { value: 'auto', label: 'Auto-detect' },
          { value: 'json', label: 'JSON' },
          { value: 'yaml', label: 'YAML' },
          { value: 'xml', label: 'XML' },
          { value: 'csv', label: 'CSV' },
        ],
      },
      {
        type: 'select',
        id: 'levels',
        label: 'Open levels',
        default: 'all',
        choices: [
          { value: 'all', label: 'All' },
          { value: '1', label: '1' },
          { value: '2', label: '2' },
          { value: '3', label: '3' },
          { value: '4', label: '4' },
        ],
      },
      {
        type: 'select',
        id: 'rows',
        label: 'Rows per box',
        default: '25',
        choices: ['10', '25', '50', '100', '500'].map((value) => ({ value, label: value })),
      },
      {
        type: 'select',
        id: 'background',
        label: 'Background',
        // A white sheet glares in the dark theme.
        default:
          typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
            ? 'dark'
            : 'white',
        choices: [
          { value: 'white', label: 'White' },
          { value: 'transparent', label: 'Transparent' },
          { value: 'dark', label: 'Dark' },
        ],
      },
    ],
  };
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/json-graph/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
