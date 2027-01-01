/** Chart Maker, Pie Chart Maker, Bar Graph Maker and Line Graph Maker share this workspace (ADR-095). */
import { useEffect, useEffectEvent, useId, useRef, useState } from 'react';
import type { ChartOptions, ChartResult } from '../../engines/chart-shared';
import { NO_LABELS } from '../../engines/chart-shared/data';
import type { Engine } from '../../workspace/contracts';
import type { ToolDefinition } from '../../registry/types';
import { FigureActions, FigureCanvas, groundOf } from './FigureView';
import { useRoomy } from './hooks';
import { Select } from './OptionsBar';
import {
  ToolWorkspace,
  type OptionSpec,
  type ViewSettings,
  type WorkspaceConfig,
} from './ToolWorkspace';

type Colors = Readonly<Record<string, string>>;

/** Which columns are drawn, and in which color. */
function Columns(props: {
  data: ChartResult;
  settings: ViewSettings;
  pie: boolean;
  scatter: boolean;
}) {
  const { data, settings, pie, scatter } = props;
  const id = useId();
  const hidden = (settings.values.hidden as readonly string[] | undefined) ?? [];
  const colors = (settings.values.colors as Colors | undefined) ?? {};
  const numeric = data.columns.filter((c) => c.numeric && c.name !== data.labelColumn);
  const colorOf = (name: string) => data.colored.find((c) => c.name === name)?.color;
  const pickColor = (name: string, value: string | undefined, label = name) =>
    value && (
      <input
        type="color"
        aria-label={`Color of ${label}`}
        title={`Color of ${label}`}
        className="h-6 w-8 shrink-0 cursor-pointer rounded-sm border border-border-input bg-surface p-0.5 pointer-coarse:h-9 pointer-coarse:w-10"
        value={value}
        onChange={(e) => settings.change({ colors: { ...colors, [name]: e.target.value } })}
      />
    );
  const shown = numeric.find((c) => !hidden.includes(c.name))?.name;
  return (
    <div className="flex flex-col gap-sm" role="group" aria-label="Data in the chart" data-columns>
      <div className="flex flex-wrap items-center gap-x-md gap-y-sm">
        {data.columns.length > 1 && (
          <span className="inline-flex max-w-full items-center gap-xs">
            <label htmlFor={`${id}l`} className="text-label-md">
              {scatter ? 'Horizontal axis' : 'Labels'}
            </label>
            <Select
              id={`${id}l`}
              value={data.labelColumn}
              onChange={(e) => settings.change({ labels: e.target.value })}
            >
              {data.columns
                .filter((c) => !scatter || c.numeric)
                .map((c) => (
                  <option key={c.name}>{c.name}</option>
                ))}
              <option>{NO_LABELS}</option>
            </Select>
          </span>
        )}
        {pie && numeric.length > 1 && (
          <span className="inline-flex max-w-full items-center gap-xs">
            <label htmlFor={`${id}v`} className="text-label-md">
              Values
            </label>
            <Select
              id={`${id}v`}
              value={shown}
              onChange={(e) =>
                settings.change({
                  hidden: numeric.map((c) => c.name).filter((n) => n !== e.target.value),
                })
              }
            >
              {numeric.map((c) => (
                <option key={c.name}>{c.name}</option>
              ))}
            </Select>
          </span>
        )}
      </div>
      <ul className="flex flex-wrap gap-x-lg gap-y-xs">
        {pie || numeric.length === 0
          ? data.colored.map(({ name, color }) => (
              <li key={name} className="inline-flex max-w-full items-center gap-xs text-body-sm">
                {pickColor(name, color)}
                <span className="truncate">{name}</span>
              </li>
            ))
          : numeric.map(({ name }) => (
              <li key={name} className="inline-flex max-w-full items-center gap-xs">
                {pickColor(name, colorOf(name))}
                {numeric.length > 1 ? (
                  <label className="inline-flex min-h-control max-w-full cursor-pointer items-center gap-xs text-body-sm">
                    <input
                      type="checkbox"
                      className="size-4 accent-primary"
                      checked={!hidden.includes(name)}
                      onChange={(e) =>
                        settings.change({
                          hidden: e.target.checked
                            ? hidden.filter((n) => n !== name)
                            : [...hidden, name],
                        })
                      }
                    />
                    <span className="truncate">{name}</span>
                  </label>
                ) : (
                  <span className="truncate text-body-sm">{name}</span>
                )}
              </li>
            ))}
      </ul>
    </div>
  );
}

function ChartView({
  data,
  settings,
  type,
}: {
  data: ChartResult;
  settings: ViewSettings;
  type: string;
}) {
  const { table } = data;
  const text = [
    data.name,
    `${table.total} rows. The values are in the table below the chart.`,
  ].join('. ');
  const room = useRef<HTMLDivElement>(null);
  const sent = useRef('');
  const { isWide } = settings;
  const change = useEffectEvent((screen: { width: number; height: number } | undefined) => {
    const key = JSON.stringify(screen ?? null);
    if (key === (sent.current || 'null')) return;
    sent.current = key;
    settings.change({ screen });
  });
  // With the settings hidden the chart is drawn for the wider space, not only shown larger.
  useEffect(() => {
    const box = room.current;
    if (!isWide || !box) return change(undefined);
    let timer = 0;
    const observer = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const width = Math.round(box.clientWidth);
        const height = Math.round(box.clientHeight);
        if (width > 0 && height > 0)
          change({ width: Math.max(480, width), height: Math.max(280, height) });
      }, 120);
    });
    observer.observe(box);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [isWide]);
  const isRoomy = useRoomy();
  const onScreen = (isWide && data.screen) || data;
  return (
    <div className="flex flex-col gap-md lg:h-full">
      <div
        ref={room}
        role="region"
        aria-label="Chart"
        // Wider than a phone, so that its text stays readable; it must scroll by keyboard too.
        // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
        tabIndex={0}
        className={`overflow-x-auto rounded-sm border border-border bg-image-checker lg:min-h-0 lg:shrink-0 lg:overflow-hidden ${isRoomy && !isWide ? 'max-h-[calc(100%-3.75rem)]' : 'lg:flex-1 lg:basis-[calc(100%-3.75rem)]'}`}
        style={{ background: groundOf(data) }} // CSSOM: allowed by CSP
      >
        <FigureCanvas figure={{ ...data, ...onScreen }} label={text} fills />
      </div>
      <p className="text-body-sm text-on-surface-secondary sm:hidden">
        Swipe sideways to see the whole chart.
      </p>
      {!settings.hasPanel && (
        <Columns
          data={data}
          settings={settings}
          pie={type === 'pie'}
          scatter={type === 'scatter'}
        />
      )}
      <details
        open={isRoomy && !isWide}
        className={`rounded-sm border border-border ${isRoomy && !isWide ? 'min-h-12 overflow-y-auto' : 'shrink-0'}`}
        data-chart-table
      >
        <summary className="min-h-control cursor-pointer px-md py-sm text-label-md">
          Show the values as a table
        </summary>
        <div
          className="overflow-x-auto border-t border-border"
          // A table that scrolls sideways has to be reachable with the keyboard.
          // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
          tabIndex={0}
          role="region"
          aria-label="Values of the chart"
        >
          <table className="w-full text-left text-body-sm tabular-nums">
            <thead className="bg-surface-secondary">
              <tr>
                {table.head.map((name, i) => (
                  <th key={i} scope="col" className={`px-md py-xs ${i ? 'text-right' : ''}`}>
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {table.rows.map(([label, ...cells], r) => (
                <tr key={r}>
                  <th scope="row" className="px-md py-xs font-normal">
                    {label}
                  </th>
                  {cells.map((cell, c) => (
                    <td key={c} className="px-md py-xs text-right">
                      {cell || <span className="text-on-surface-muted">no value</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {table.total > table.rows.length && (
          <p className="border-t border-border px-md py-sm text-body-sm text-on-surface-secondary">
            The first {table.rows.length} of {table.total.toLocaleString('en-US')} rows.
          </p>
        )}
      </details>
    </div>
  );
}

export const chartTexts: readonly OptionSpec[] = [
  { type: 'text', id: 'title', tab: 'Text', label: 'Title', default: '', placeholder: 'No title' },
];
export const axisTexts: readonly OptionSpec[] = [
  { type: 'text', id: 'xLabel', tab: 'Text', label: 'Name of the label axis', default: '' },
  { type: 'text', id: 'yLabel', tab: 'Text', label: 'Name of the value axis', default: '' },
];
export const lookOptions = (shape: 'wide' | 'standard' = 'wide'): readonly OptionSpec[] => [
  {
    type: 'select',
    id: 'shape',
    tab: 'Style',
    label: 'Shape',
    hint: 'The proportions of the picture you download.',
    default: shape,
    choices: [
      { value: 'wide', label: 'Wide (16:9)' },
      { value: 'standard', label: 'Standard (4:3)' },
      { value: 'square', label: 'Square' },
    ],
  },
  {
    type: 'select',
    id: 'background',
    tab: 'Style',
    label: 'Background',
    default: 'white',
    choices: [
      { value: 'white', label: 'White' },
      { value: 'transparent', label: 'Transparent' },
      { value: 'dark', label: 'Dark' },
    ],
  },
];
export const readOptions: readonly OptionSpec[] = [
  {
    type: 'select',
    id: 'header',
    tab: 'Data',
    label: 'First row',
    hint: 'Whether the first row holds the names of the columns or already a value.',
    default: 'auto',
    choices: [
      { value: 'auto', label: 'Detect' },
      { value: 'yes', label: 'Column names' },
      { value: 'no', label: 'Data' },
    ],
  },
  {
    type: 'text',
    id: 'sheet',
    tab: 'Data',
    label: 'Sheet of an Excel file',
    default: '',
    placeholder: 'First sheet',
  },
];
export const sortOption = (initial: 'none' | 'desc'): OptionSpec => ({
  type: 'select',
  id: 'sort',
  tab: 'Chart',
  label: 'Sort',
  hint: 'The order of the bars or slices.',
  default: initial,
  choices: [
    { value: 'none', label: 'As in the data' },
    { value: 'desc', label: 'Largest first' },
    { value: 'asc', label: 'Smallest first' },
    { value: 'name', label: 'By name' },
  ],
});
export const combineOption: OptionSpec = {
  type: 'select',
  id: 'combine',
  tab: 'Chart',
  label: 'Repeats',
  hint: 'What happens when the same label is in several rows.',
  default: 'sum',
  choices: [
    { value: 'sum', label: 'Add up' },
    { value: 'average', label: 'Average' },
    { value: 'count', label: 'Count rows' },
    { value: 'none', label: 'Keep apart' },
  ],
};
export const arrangeOption: OptionSpec = {
  type: 'select',
  id: 'arrange',
  tab: 'Chart',
  label: 'Group',
  hint: 'How several columns of numbers share one label.',
  default: 'grouped',
  choices: [
    { value: 'grouped', label: 'Side by side' },
    { value: 'stacked', label: 'Stacked' },
    { value: 'percent', label: 'Shares of 100%' },
  ],
};

export function ChartWorkspace(props: {
  name: string;
  sample: string;
  tool: ToolDefinition & Required<Pick<ToolDefinition, 'limits'>>;
  engine: Engine<ChartOptions | undefined>;
  createWorker: () => Worker;
  options: readonly OptionSpec[];
  /** Used when the visitor cannot choose the kind of chart. */
  type?: string;
}) {
  const { name, sample, tool, options, type } = props;
  const [session, setSession] = useState(0);
  const config: WorkspaceConfig = {
    toolName: name,
    limits: tool.limits,
    sampleInput: sample,
    dataHandlingHref: '#limits-and-resource-protection',
    autoPreferenceKey: `cdt:ws:${tool.slug}`,
    inputLabel: 'Data',
    outputLabel: 'Chart',
    language: 'plain',
    binaryUpload: true,
    renderBinaryInput: () => (
      <p className="text-body-sm text-on-surface-secondary">
        Select Clear to go back to typing or pasting.
      </p>
    ),
    split: 36,
    tall: true,
    outputView: {
      label: 'Chart',
      textLabel: 'Table',
      regionLabel: 'Chart and values',
      ownExport: true,
      toolbar: (data, { stale }) => <FigureActions figure={data as ChartResult} ready={!stale} />,
      panel: {
        tab: 'Style',
        render: (data, settings) => (
          <Columns
            data={data as ChartResult}
            settings={settings}
            pie={(type ?? (data as ChartResult).type) === 'pie'}
            scatter={(data as ChartResult).type === 'scatter'}
          />
        ),
      },
      render: (data, _, settings) => (
        <ChartView
          data={data as ChartResult}
          settings={settings}
          type={type ?? (data as ChartResult).type}
        />
      ),
    },
    processLabel: 'Draw chart',
    processIcon: tool.icon,
    validLabel: 'Chart drawn',
    invalidLabel: 'Not drawn',
    downloadName: 'chart.tsv',
    downloadMime: 'text/tab-separated-values;charset=utf-8',
    accept:
      '.csv,.tsv,.txt,.json,.xlsx,.xlsm,text/csv,application/json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    inputPlaceholder: 'Paste cells from a spreadsheet, CSV or JSON, or drop a file',
    outputPlaceholder: 'The chart will appear here.',
    options,
  };
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={props.engine}
      createWorker={props.createWorker}
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
