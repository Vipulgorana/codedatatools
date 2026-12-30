/**
 * Reusable form-input -> structured result table workspace (`template: 'form-convert'`).
 * Used by Unix Timestamp Converter, Cron Expression Parser, Number Base Converter and others.
 * Evaluates live as inputs change with zero storage/network persistence of user input.
 */
import { useState, type ReactNode } from 'react';
import { buttonClass } from '../../components/ui/variants';
import type { StatusTone } from '../../components/ui/variants';
import type { IconName } from '../../icons/material-symbols';
import type { Handover } from '../../workspace/handover';
import { Icon } from './Icon';
import { useHandover } from './hooks';
import {
  Announcer,
  Message,
  ResetButton,
  SelectionNote,
  ToolbarButton,
  WorkspaceFooter,
} from './parts';
import { Select } from './OptionsBar';
import { TimeZoneField } from './TimeZoneField';

export type FormFieldSpec =
  | {
      type: 'text';
      id: string;
      label: string | ((values: FormValues) => string);
      default: string;
      placeholder?: string;
      monospace?: boolean;
      presets?: readonly { label: string; value: string | (() => string) }[];
      /** Takes several lines, and grows with them. */
      multiline?: boolean;
      /** Hidden like a password until the visitor asks to see it. */
      secret?: boolean;
    }
  | {
      type: 'select';
      id: string;
      label: string;
      default: string;
      choices: readonly { value: string; label: string }[];
      /** Other fields that change with this choice. */
      onChoose?: (values: FormValues) => FormValues;
    }
  | { type: 'zone'; id: string; label: string; default: string }
  | { type: 'date'; id: string; label: string; default: string }
  | {
      type: 'number';
      id: string;
      label: string;
      default: number;
      min: number;
      max: number;
    };

export type FormValues = Record<string, string | number>;

export interface FormConvertRow {
  id: string;
  label: string;
  value: string;
  monospace?: boolean;
}

/** Results for several inputs at once. The first cell of a row names its input. */
export interface FormConvertTable {
  columns: readonly string[];
  rows: readonly { id: string; cells: readonly string[]; error?: string }[];
}

export interface FormConvertOutput {
  ok: true;
  rows: FormConvertRow[];
  /** Shown instead of `rows`. */
  table?: FormConvertTable;
  infoTone?: StatusTone;
  listTitle?: string;
  listItems?: string[];
  /** Adds the list to "Copy all". */
  copyList?: boolean;
  info?: string;
  jsonPayload: unknown;
}

export interface FormConvertError {
  ok: false;
  message: string;
  /** Say nothing until the button is used: an empty field on a fresh page is not a mistake. */
  quiet?: boolean;
}

export interface FormConvertConfig {
  toolName: string;
  processLabel: string;
  processIcon: IconName;
  resultHeading: string;
  downloadName: string;
  fields: readonly FormFieldSpec[];
  /** The field that takes a text selected on another page (ADR-100) or given on the homepage. */
  selectionField?: string;
  convert: (values: FormValues) => FormConvertOutput | FormConvertError;
  /** Extra controls between the fields and the buttons. `set` changes fields like typing does. */
  extra?: (values: FormValues, set: (patch: FormValues) => void) => ReactNode;
}

function tableToTsv(table: FormConvertTable): string {
  return [
    table.columns,
    ...table.rows.map((row) => (row.error ? [...row.cells, row.error] : row.cells)),
  ]
    .map((cells) => cells.join('\t'))
    .join('\n');
}

function buildDefaults(fields: readonly FormFieldSpec[]): FormValues {
  const out: FormValues = {};
  for (const f of fields) out[f.id] = f.default;
  return out;
}

export function FormConvertWorkspace({ config }: { config: FormConvertConfig }) {
  const [values, setValues] = useState<FormValues>(() => buildDefaults(config.fields));
  const [output, setOutput] = useState<FormConvertOutput | FormConvertError>(() =>
    config.convert(values),
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyNote, setCopyNote] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [asked, setAsked] = useState(false);
  const [selection, setSelection] = useState<Handover['selection']>();

  const selectionField = config.selectionField;
  const focusSelectionField = () =>
    selectionField && document.getElementById(`fc-${selectionField}`)?.focus();
  useHandover({
    getTexts: () => [],
    receive: ({ texts, selection: origin }) => {
      if (!selectionField || (!origin && !texts[0])) return;
      evaluate({ ...values, [selectionField]: texts[0] ?? '' });
      setSelection(origin);
    },
    run: () => focusSelectionField(),
  });

  function evaluate(nextValues: FormValues) {
    setValues(nextValues);
    setCopiedId(null);
    setCopyNote(null);
    setOutput(config.convert(nextValues));
  }

  async function copyText(text: string, id: string, note: string) {
    if (!navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setCopyNote(note);
    } catch {
      setCopyNote('Clipboard unavailable in this browser context.');
    }
  }

  function handleDownload() {
    if (!output.ok) return;
    const blob = new Blob([JSON.stringify(output.jsonPayload, null, 2) + '\n'], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = config.downloadName;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /** Many short results stand in two columns on a wide screen, so that more of them are in view. */
  const isShort =
    output.ok &&
    output.rows.length >= 6 &&
    output.rows.every((r) => r.value.length <= 44 && !r.value.includes('\n'));

  return (
    <section
      aria-label={`${config.toolName} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={output.ok ? 'success' : 'invalid'}
    >
      <form
        className="flex flex-col gap-md rounded-md border border-border bg-surface-secondary p-md"
        onSubmit={(e) => {
          e.preventDefault();
          setAsked(true);
          evaluate(values);
        }}
      >
        {selectionField && (
          <SelectionNote
            selection={selection}
            isEmpty={values[selectionField] === ''}
            onClear={() => {
              evaluate({ ...values, [selectionField]: '' });
              focusSelectionField();
            }}
          />
        )}
        <div className="grid grid-cols-1 gap-md sm:grid-cols-2 lg:grid-cols-3">
          {config.fields.map((field) => {
            const val = values[field.id] ?? field.default;
            if (field.type === 'text') {
              const controlClass = `min-h-control-md min-w-[min(100%,14rem)] flex-1 rounded-base border border-border-input bg-surface px-md py-xs text-body-sm text-on-surface ${
                field.monospace ? 'font-mono' : ''
              }`;
              return (
                <div
                  key={field.id}
                  // One column of the grid unless the field needs more, so that the edges line up.
                  className={`flex flex-col gap-xs ${
                    field.multiline
                      ? 'sm:col-span-2 lg:col-span-3'
                      : field.presets
                        ? 'sm:col-span-2 lg:col-span-2'
                        : ''
                  }`}
                >
                  <label
                    htmlFor={`fc-${field.id}`}
                    className="text-label-md text-on-surface-secondary"
                  >
                    {typeof field.label === 'string' ? field.label : field.label(values)}
                  </label>
                  <div className={`flex flex-wrap gap-xs ${field.multiline ? 'items-start' : ''}`}>
                    {field.multiline ? (
                      <textarea
                        id={`fc-${field.id}`}
                        value={String(val)}
                        placeholder={field.placeholder}
                        rows={Math.min(Math.max(String(val).split('\n').length, 2), 10)}
                        spellCheck={false}
                        className={`${controlClass} resize-y`}
                        onChange={(e) => evaluate({ ...values, [field.id]: e.target.value })}
                      />
                    ) : (
                      <input
                        id={`fc-${field.id}`}
                        type={field.secret && !revealed ? 'password' : 'text'}
                        autoComplete={field.secret ? 'off' : undefined}
                        spellCheck={field.secret ? false : undefined}
                        value={String(val)}
                        placeholder={field.placeholder}
                        className={controlClass}
                        onChange={(e) => evaluate({ ...values, [field.id]: e.target.value })}
                      />
                    )}
                    {field.secret && (
                      <button
                        type="button"
                        className={buttonClass('secondary', 'sm')}
                        aria-pressed={revealed}
                        onClick={() => setRevealed(!revealed)}
                      >
                        Show
                      </button>
                    )}
                    {field.presets?.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        className={buttonClass('secondary', 'sm')}
                        onClick={() => {
                          const next = typeof p.value === 'function' ? p.value() : p.value;
                          evaluate({ ...values, [field.id]: next });
                        }}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            }
            if (field.type === 'zone') {
              return (
                <TimeZoneField
                  key={field.id}
                  id={`fc-${field.id}`}
                  label={field.label}
                  value={String(val)}
                  onChange={(value) => evaluate({ ...values, [field.id]: value })}
                />
              );
            }
            if (field.type === 'date') {
              return (
                <label
                  key={field.id}
                  htmlFor={`fc-${field.id}`}
                  className="flex flex-col gap-xs text-label-md text-on-surface"
                >
                  <span className="text-on-surface-secondary">{field.label}</span>
                  <input
                    id={`fc-${field.id}`}
                    type="date"
                    className="min-h-control-md rounded-base border border-border-input bg-surface px-md py-xs text-body-sm text-on-surface"
                    value={String(val)}
                    onChange={(e) => evaluate({ ...values, [field.id]: e.target.value })}
                  />
                </label>
              );
            }
            if (field.type === 'select') {
              return (
                <label
                  key={field.id}
                  htmlFor={`fc-${field.id}`}
                  className="flex flex-col gap-xs text-label-md text-on-surface"
                >
                  <span className="text-on-surface-secondary">{field.label}</span>
                  <Select
                    id={`fc-${field.id}`}
                    className="min-h-control-md w-full"
                    value={String(val)}
                    onChange={(e) => {
                      const next = { ...values, [field.id]: e.target.value };
                      evaluate({ ...next, ...field.onChoose?.(next) });
                    }}
                  >
                    {field.choices.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </Select>
                </label>
              );
            }
            return (
              <label
                key={field.id}
                htmlFor={`fc-${field.id}`}
                className="flex flex-col gap-xs text-label-md text-on-surface"
              >
                <span className="text-on-surface-secondary">{field.label}</span>
                <input
                  id={`fc-${field.id}`}
                  type="number"
                  min={field.min}
                  max={field.max}
                  className="min-h-control-md rounded-base border border-border-input bg-surface px-md py-xs font-mono text-body-sm text-on-surface tabular-nums"
                  value={Number(val)}
                  onChange={(e) => {
                    const parsed = Number.parseInt(e.target.value, 10);
                    evaluate({
                      ...values,
                      [field.id]: Number.isNaN(parsed) ? field.min : parsed,
                    });
                  }}
                />
              </label>
            );
          })}
        </div>

        {config.extra?.(values, (patch) => evaluate({ ...values, ...patch }))}

        <div className="flex flex-wrap items-center gap-sm">
          <button type="submit" className={buttonClass('primary', 'md')} data-action="process">
            <Icon name={config.processIcon} size={18} />
            {config.processLabel}
          </button>

          <ToolbarButton
            icon="content_copy"
            disabled={!output.ok}
            reason="invalid input"
            onClick={() => {
              if (!output.ok) return;
              const summary = output.table
                ? tableToTsv(output.table)
                : [
                    ...output.rows.map((r) => `${r.label}: ${r.value}`),
                    ...(output.copyList && output.listItems?.length
                      ? ['', ...output.listItems]
                      : []),
                  ].join('\n');
              void copyText(summary, '__all__', 'Copied all results');
            }}
          >
            Copy all
          </ToolbarButton>

          <ToolbarButton
            icon="download"
            disabled={!output.ok}
            reason="invalid input"
            onClick={handleDownload}
          >
            Download JSON
          </ToolbarButton>

          <ResetButton onClick={() => evaluate(buildDefaults(config.fields))} />
        </div>
      </form>

      <Announcer
        message={output.ok ? (copyNote ?? ['Valid', output.info].filter(Boolean).join('. ')) : ''}
      />
      {!output.ok ? (
        output.quiet && !asked ? null : (
          <Message tone="error" role="alert" title={output.message} />
        )
      ) : (
        <div className="flex flex-col gap-md" data-panel="output">
          {output.info && <Message tone={output.infoTone ?? 'info'} title={output.info} />}

          <div className="rounded-md border border-border bg-surface-secondary">
            <div className="flex flex-wrap items-center justify-between gap-sm border-b border-border px-md py-xs">
              <span className="text-label-md text-on-surface">{config.resultHeading}</span>
              {copyNote && <span className="text-label-sm text-primary">{copyNote}</span>}
            </div>

            {output.table && (
              <ResultTable
                table={output.table}
                label={config.resultHeading}
                copiedId={copiedId}
                onCopy={(text, id, note) => void copyText(text, id, note)}
              />
            )}
            {!output.table && (
              <dl
                className={`bg-editor *:border-b *:border-border *:last:border-b-0 ${isShort ? 'lg:grid lg:grid-cols-2 lg:gap-x-xl lg:*:nth-last-2:odd:border-b-0' : ''}`}
              >
                {output.rows.map((row) => (
                  <div
                    key={row.id}
                    data-result-row={row.id}
                    className="flex flex-wrap items-center justify-between gap-sm px-md py-sm lg:py-xs"
                  >
                    <dt className="min-w-[min(11.5rem,100%)] text-label-md text-on-surface-secondary">
                      {row.label}
                    </dt>
                    <dd className="flex min-w-0 flex-1 basis-44 flex-wrap items-center justify-between gap-sm">
                      <span
                        // A long result scrolls, and the keyboard has to reach it (WCAG 2.1.1).
                        {...(row.value.includes('\n')
                          ? { tabIndex: 0, role: 'region', 'aria-label': row.label }
                          : {})}
                        className={`min-w-0 flex-1 text-body-sm text-on-editor select-all ${
                          row.monospace ? 'font-mono [overflow-wrap:anywhere]' : 'break-words'
                        } ${
                          row.value.includes('\n')
                            ? 'max-h-64 overflow-y-auto whitespace-pre-wrap'
                            : ''
                        }`}
                      >
                        {row.value}
                      </span>
                      <button
                        type="button"
                        className={buttonClass('ghost', 'sm')}
                        aria-label={`${copiedId === row.id ? 'Copied' : 'Copy'} ${row.label}`}
                        onClick={() => void copyText(row.value, row.id, `Copied ${row.label}`)}
                      >
                        <Icon
                          name={copiedId === row.id ? 'check_circle' : 'content_copy'}
                          size={16}
                        />
                        <span>{copiedId === row.id ? 'Copied' : 'Copy'}</span>
                      </button>
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>

          {output.listItems && output.listItems.length > 0 && (
            <div className="rounded-md border border-border bg-surface-secondary">
              <div className="border-b border-border px-md py-xs text-label-md text-on-surface">
                {output.listTitle ?? 'Next runs'}
              </div>
              <ol className="divide-y divide-border bg-editor px-md py-xs font-mono text-mono-sm text-on-editor">
                {output.listItems.map((item, idx) => (
                  <li key={`${idx}-${item}`} className="py-xs [overflow-wrap:anywhere]">
                    {item}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}

      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}

function ResultTable({
  table,
  label,
  copiedId,
  onCopy,
}: {
  table: FormConvertTable;
  label: string;
  copiedId: string | null;
  onCopy: (text: string, id: string, note: string) => void;
}) {
  return (
    <div
      role="region"
      aria-label={label}
      // Focusable so the keyboard can scroll it (WCAG 2.1.1).
      // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
      tabIndex={0}
      className="max-h-[60dvh] overflow-auto bg-editor"
    >
      <table className="w-full border-collapse text-left text-body-sm text-on-editor">
        <thead>
          <tr>
            {table.columns.map((column) => (
              <th
                key={column}
                scope="col"
                className="px-md pt-sm text-label-md whitespace-nowrap text-on-surface-secondary"
              >
                {column}
              </th>
            ))}
          </tr>
          <tr className="border-b border-border">
            {table.columns.map((column, index) => {
              const id = `column-${index}`;
              const copied = copiedId === id;
              return (
                <td key={column} className="px-xs pb-xs">
                  {index > 0 && (
                    <button
                      type="button"
                      className={buttonClass('ghost', 'sm')}
                      aria-label={`${copied ? 'Copied' : 'Copy'} ${column} column`}
                      onClick={() =>
                        // A row without a result stays as an empty line, so rows still line up.
                        onCopy(
                          table.rows.map((row) => row.cells[index] ?? '').join('\n'),
                          id,
                          `Copied ${column}`,
                        )
                      }
                    >
                      <Icon name={copied ? 'check_circle' : 'content_copy'} size={16} />
                      <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                  )}
                </td>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {table.rows.map((row) => (
            <tr key={row.id} data-result-row={row.id}>
              {row.cells.map((cell, index) =>
                index === 0 ? (
                  <th
                    key={index}
                    scope="row"
                    className="max-w-[20rem] min-w-[12rem] px-md py-xs font-mono font-normal break-all"
                  >
                    {cell}
                  </th>
                ) : (
                  <td key={index} className="px-md py-xs font-mono whitespace-nowrap">
                    {cell}
                  </td>
                ),
              )}
              {row.error && (
                <td
                  colSpan={table.columns.length - row.cells.length}
                  className="px-md py-xs text-error-fg"
                >
                  {row.error}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
