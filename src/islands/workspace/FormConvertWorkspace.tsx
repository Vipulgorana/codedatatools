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
import { copyToClipboard } from '../../workspace/deliver';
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
import { Choices, DateField, inputClass } from './answer-parts';

export type FormFieldSpec = {
  /** Left out while it has no effect on the answer. */
  showWhen?: (values: FormValues) => boolean;
  /** One sentence under the field. */
  hint?: string;
} & (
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
      /** All choices in view, as buttons, where there are only a few short ones. */
      buttons?: boolean;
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
    }
);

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
  /** The answer, drawn large. Without it the first row is the answer. */
  hero?: {
    row?: string;
    /** Shown instead of the row's value. */
    value?: string | undefined;
    /** The smaller rest of the answer, on the same line. */
    small?: string | undefined;
    sentence?: string | undefined;
    tone?: 'good' | 'bad' | undefined;
  };
  /** The tool's own drawing of the whole answer, in place of the rows. */
  answer?: ReactNode | ((set: (patch: FormValues) => void) => ReactNode);
  /** A drawing of the answer, between it and the other rows. It may change fields with `set`. */
  visual?: ReactNode | ((set: (patch: FormValues) => void) => ReactNode);
}

export interface FormConvertError {
  ok: false;
  message: string;
  /** Say nothing until the button is used: an empty field on a fresh page is not a mistake. */
  quiet?: boolean;
}

export interface FormConvertConfig {
  toolName: string;
  /** A main button, only where pressing it does something that typing does not. */
  process?: { label: string; icon: IconName };
  resultHeading: string;
  fields: readonly FormFieldSpec[];
  /** The field that takes a text selected on another page (ADR-100) or given on the homepage. */
  selectionField?: string;
  convert: (values: FormValues) => FormConvertOutput | FormConvertError;
  /** Extra controls below the fields. `set` changes fields like typing does. */
  extra?: (values: FormValues, set: (patch: FormValues) => void) => ReactNode;
  /** Controls above the fields. */
  lead?: (values: FormValues, set: (patch: FormValues) => void) => ReactNode;
  /** The tool's own controls, in place of the fields above. */
  form?: (values: FormValues, set: (patch: FormValues) => void) => ReactNode;
  /** What was typed above the answer, not beside it, for an answer that needs the width. */
  stacked?: boolean;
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

  const set = (patch: FormValues) => evaluate({ ...values, ...patch });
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
      await copyToClipboard(text);
      setCopiedId(id);
      setCopyNote(note);
    } catch {
      setCopyNote('Clipboard unavailable in this browser context.');
    }
  }

  return (
    <section
      aria-label={`${config.toolName} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={output.ok ? 'success' : 'invalid'}
    >
      <div
        className={`cdt-answer rounded-md border border-border-strong bg-surface ${config.stacked ? '' : 'lg:grid lg:grid-cols-[23.75rem_minmax(0,1fr)]'}`}
      >
        <form
          className={`cdt-answer-in flex min-w-0 flex-col gap-md p-md lg:p-lg ${config.stacked ? 'border-b border-border' : 'lg:border-r lg:border-border'}`}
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
          {config.lead?.(values, set)}
          {config.form?.(values, set)}
          {!config.form && (
            <div
              className={
                config.stacked
                  ? 'grid gap-md sm:grid-cols-2 lg:grid-cols-4'
                  : 'flex flex-col gap-md'
              }
            >
              {config.fields.map((field) => {
                if (field.showWhen && !field.showWhen(values)) return null;
                const val = values[field.id] ?? field.default;
                if (field.type === 'text') {
                  const controlClass = `${inputClass} flex-1 basis-40 ${field.monospace ? 'font-mono' : ''}`;
                  return (
                    <div key={field.id} className="flex min-w-0 flex-col gap-xs">
                      <label
                        htmlFor={`fc-${field.id}`}
                        className="text-label-md text-on-surface-secondary"
                      >
                        {typeof field.label === 'string' ? field.label : field.label(values)}
                      </label>
                      <div
                        className={`flex flex-wrap gap-xs ${field.multiline ? 'items-start' : ''}`}
                      >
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
                      {field.hint && (
                        <p className="text-body-sm text-on-surface-secondary">{field.hint}</p>
                      )}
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
                    <DateField
                      key={field.id}
                      id={`fc-${field.id}`}
                      label={field.label}
                      value={String(val)}
                      onChange={(value) => evaluate({ ...values, [field.id]: value })}
                    />
                  );
                }
                if (field.type === 'select') {
                  if (field.buttons)
                    return (
                      <Choices
                        key={field.id}
                        label={field.label}
                        value={String(val)}
                        choices={field.choices}
                        onChoose={(value) => {
                          const next = { ...values, [field.id]: value };
                          evaluate({ ...next, ...field.onChoose?.(next) });
                        }}
                      />
                    );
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
          )}

          {config.extra?.(values, set)}

          <div className="flex flex-wrap items-center gap-sm">
            {config.process && (
              <button
                type="submit"
                className={`${buttonClass('primary', 'md')} flex-1`}
                data-action="process"
              >
                <Icon name={config.process.icon} size={18} />
                {config.process.label}
              </button>
            )}
            <ResetButton onClick={() => evaluate(buildDefaults(config.fields))} />
          </div>
        </form>

        <div className="cdt-answer-out flex min-w-0 flex-col gap-md p-md lg:p-lg">
          <Announcer
            message={
              output.ok ? (copyNote ?? ['Valid', output.info].filter(Boolean).join('. ')) : ''
            }
          />
          {!output.ok ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-sm">
                <h2 className="text-label-md text-on-surface-secondary">{config.resultHeading}</h2>
                <ToolbarButton
                  icon="content_copy"
                  variant="secondary"
                  disabled
                  reason="there is no result"
                  onClick={() => undefined}
                >
                  Copy all
                </ToolbarButton>
              </div>
              {output.quiet && !asked ? (
                <p className="text-body-md text-on-surface-secondary">{output.message}</p>
              ) : (
                <Message tone="error" role="alert" title={output.message} />
              )}
            </>
          ) : (
            <div className="flex flex-col gap-md" data-panel="output">
              {output.info && <Message tone={output.infoTone ?? 'info'} title={output.info} />}
              <div className="flex flex-wrap items-center justify-between gap-sm">
                <h2 className="text-label-md text-on-surface-secondary">{config.resultHeading}</h2>
                <ToolbarButton
                  icon="content_copy"
                  variant="secondary"
                  onClick={() => {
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
                  {copiedId === '__all__' ? 'Copied' : 'Copy all'}
                </ToolbarButton>
              </div>

              {output.table ? (
                <ResultTable
                  table={output.table}
                  label={config.resultHeading}
                  copiedId={copiedId}
                  onCopy={(text, id, note) => void copyText(text, id, note)}
                />
              ) : output.answer ? (
                typeof output.answer === 'function' ? (
                  output.answer(set)
                ) : (
                  output.answer
                )
              ) : (
                <Answer
                  output={output}
                  set={set}
                  copiedId={copiedId}
                  onCopy={(text, id, note) => void copyText(text, id, note)}
                />
              )}

              {output.listItems && output.listItems.length > 0 && (
                <div className="rounded-md border border-border bg-surface">
                  <div className="border-b border-border px-md py-xs text-label-md text-on-surface">
                    {output.listTitle ?? 'Next runs'}
                  </div>
                  <ol className="divide-y divide-border px-md py-xs font-mono text-mono-sm text-on-editor">
                    {output.listItems.map((item, idx) => (
                      <li key={`${idx}-${item}`} className="py-xs [overflow-wrap:anywhere]">
                        {item}
                      </li>
                    ))}
                  </ol>
                </div>
              )}
              {copyNote && <span className="text-label-sm text-primary">{copyNote}</span>}
            </div>
          )}
        </div>
      </div>

      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}

/** The answer large, then every other row as a small fact with its own copy button. */
function Answer({
  output,
  set,
  copiedId,
  onCopy,
}: {
  output: FormConvertOutput;
  set: (patch: FormValues) => void;
  copiedId: string | null;
  onCopy: (text: string, id: string, note: string) => void;
}) {
  const { hero, rows } = output;
  const first = rows.find((row) => row.id === hero?.row) ?? rows[0];
  if (!first) return null;
  const ordered = [first, ...rows.filter((row) => row !== first)];
  const visual = typeof output.visual === 'function' ? output.visual(set) : output.visual;
  return (
    <>
      <dl className="grid grid-cols-2 gap-x-lg xl:grid-cols-3">
        {ordered.map((row) => {
          const isHero = row === first;
          const shown = (isHero && hero?.value) || row.value;
          const lines = shown.includes('\n');
          const size = !isHero
            ? 'text-body-md font-semibold'
            : lines || shown.length > 40
              ? 'text-body-lg font-semibold'
              : shown.length > 16
                ? 'text-2xl leading-tight font-semibold sm:text-3xl'
                : 'text-4xl leading-tight font-semibold sm:text-5xl';
          const tone =
            isHero && hero?.tone
              ? hero.tone === 'good'
                ? 'text-success-fg'
                : 'text-error-fg'
              : 'text-on-editor';
          const cell = (
            <div
              key={row.id}
              data-result-row={row.id}
              data-hero={isHero ? '' : undefined}
              className={`flex min-w-0 flex-col ${
                isHero
                  ? 'col-span-full pb-md'
                  : `border-t border-border-strong py-sm ${lines || row.value.length > 26 ? 'col-span-full xl:col-span-2' : ''}`
              }`}
            >
              <dt className={isHero ? 'sr-only' : 'order-2 text-body-sm text-on-surface-secondary'}>
                {row.label}
              </dt>
              <dd className="flex min-w-0 items-start justify-between gap-xs">
                <span
                  // A long result scrolls, and the keyboard has to reach it (WCAG 2.1.1).
                  {...(lines ? { tabIndex: 0, role: 'region', 'aria-label': row.label } : {})}
                  className={`min-w-0 select-all ${isHero && !lines ? '' : 'flex-1'} ${size} ${tone} ${
                    row.monospace && !(isHero && hero?.value)
                      ? 'font-mono [overflow-wrap:anywhere]'
                      : 'break-words'
                  } ${lines ? 'max-h-64 overflow-y-auto whitespace-pre-wrap' : ''}`}
                >
                  {shown}
                </span>
                {isHero && hero?.small && <span className="sr-only">{hero.small}</span>}
                <button
                  type="button"
                  className={buttonClass('ghost', 'sm')}
                  aria-label={`${copiedId === row.id ? 'Copied' : 'Copy'} ${row.label}`}
                  onClick={() => onCopy(row.value, row.id, `Copied ${row.label}`)}
                >
                  <Icon name={copiedId === row.id ? 'check_circle' : 'content_copy'} size={16} />
                </button>
              </dd>
              {isHero && hero?.small && (
                <dd aria-hidden="true" className="text-xl text-on-surface-secondary">
                  {hero.small}
                </dd>
              )}
              {isHero && hero?.sentence && (
                <dd className="pt-xs text-body-md text-on-surface-secondary">{hero.sentence}</dd>
              )}
              {/* Wrapped, so that `dd > span` stays the value alone. */}
              {isHero && visual && (
                <dd className="pt-md">
                  <div>{visual}</div>
                </dd>
              )}
            </div>
          );
          return cell;
        })}
      </dl>
    </>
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
