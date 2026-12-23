/**
 * Reusable form-input -> structured result table workspace (`template: 'form-convert'`).
 * Used by Unix Timestamp Converter, Cron Expression Parser and Number Base Converter.
 * Evaluates live as inputs change with zero storage/network persistence of user input.
 */
import { useState, type ReactNode } from 'react';
import { badgeTones, buttonClass } from '../../components/ui/variants';
import type { IconName } from '../../icons/material-symbols';
import { Icon } from './Icon';
import { Announcer, Message, ToolbarButton, WorkspaceFooter } from './parts';

export type FormFieldSpec =
  | {
      type: 'text';
      id: string;
      label: string;
      default: string;
      placeholder?: string;
      monospace?: boolean;
      presets?: readonly { label: string; value: string | (() => string) }[];
    }
  | {
      type: 'select';
      id: string;
      label: string;
      default: string;
      choices: readonly { value: string; label: string }[];
    }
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

export interface FormConvertOutput {
  ok: true;
  rows: FormConvertRow[];
  listTitle?: string;
  listItems?: string[];
  info?: string;
  jsonPayload: unknown;
}

export interface FormConvertError {
  ok: false;
  message: string;
}

export interface FormConvertConfig {
  toolName: string;
  processLabel: string;
  processIcon: IconName;
  resultHeading: string;
  downloadName: string;
  fields: readonly FormFieldSpec[];
  convert: (values: FormValues) => FormConvertOutput | FormConvertError;
  /** Extra controls between the fields and the buttons. `set` changes fields like typing does. */
  extra?: (values: FormValues, set: (patch: FormValues) => void) => ReactNode;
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
          evaluate(values);
        }}
      >
        <div className="grid grid-cols-1 gap-md sm:grid-cols-2 lg:grid-cols-3">
          {config.fields.map((field) => {
            const val = values[field.id] ?? field.default;
            if (field.type === 'text') {
              return (
                <div key={field.id} className="flex flex-col gap-xs sm:col-span-2 lg:col-span-2">
                  <label
                    htmlFor={`fc-${field.id}`}
                    className="text-label-md text-on-surface-secondary"
                  >
                    {field.label}
                  </label>
                  <div className="flex flex-wrap gap-xs">
                    <input
                      id={`fc-${field.id}`}
                      type="text"
                      value={String(val)}
                      placeholder={field.placeholder}
                      className={`min-h-9 min-w-[min(100%,14rem)] flex-1 rounded-base border border-border-input bg-surface px-md py-xs text-body-sm text-on-surface ${
                        field.monospace ? 'font-mono' : ''
                      }`}
                      onChange={(e) => evaluate({ ...values, [field.id]: e.target.value })}
                    />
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
            if (field.type === 'select') {
              return (
                <label
                  key={field.id}
                  htmlFor={`fc-${field.id}`}
                  className="flex flex-col gap-xs text-label-md text-on-surface"
                >
                  <span className="text-on-surface-secondary">{field.label}</span>
                  <select
                    id={`fc-${field.id}`}
                    className="min-h-9 rounded-base border border-border-input bg-surface px-md py-xs text-body-sm text-on-surface"
                    value={String(val)}
                    onChange={(e) => evaluate({ ...values, [field.id]: e.target.value })}
                  >
                    {field.choices.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </label>
              );
            }
            return (
              <label
                key={field.id}
                htmlFor={`fc-${field.id}`}
                className="flex flex-col gap-xs text-label-md text-on-surface"
              >
                <span className="text-on-surface-secondary">
                  {field.label} ({field.min}–{field.max})
                </span>
                <input
                  id={`fc-${field.id}`}
                  type="number"
                  min={field.min}
                  max={field.max}
                  className="min-h-9 rounded-base border border-border-input bg-surface px-md py-xs font-mono text-body-sm text-on-surface tabular-nums"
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
              const summary = output.rows.map((r) => `${r.label}: ${r.value}`).join('\n');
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

          <button
            type="button"
            className={`${buttonClass('secondary', 'sm')} ml-auto`}
            onClick={() => evaluate(buildDefaults(config.fields))}
          >
            Reset
          </button>
        </div>
      </form>

      <Announcer
        message={output.ok ? (copyNote ?? ['Valid', output.info].filter(Boolean).join('. ')) : ''}
      />
      {!output.ok ? (
        <Message tone="error" role="alert" title={output.message} />
      ) : (
        <div className="flex flex-col gap-md" data-panel="output">
          {output.info && <Message tone="info" title={output.info} />}

          <div className="rounded-md border border-border bg-surface-secondary">
            <div className="flex flex-wrap items-center justify-between gap-sm border-b border-border px-md py-xs">
              <span className="text-label-md text-on-surface">{config.resultHeading}</span>
              <span
                className={`rounded-sm border px-xs py-0.5 text-label-sm ${badgeTones.success}`}
              >
                {copyNote ?? 'Valid'}
              </span>
            </div>

            <dl className="divide-y divide-border bg-editor">
              {output.rows.map((row) => (
                <div
                  key={row.id}
                  data-result-row={row.id}
                  className="flex flex-wrap items-center justify-between gap-sm px-md py-sm"
                >
                  <dt className="min-w-[10rem] text-label-md text-on-surface-secondary">
                    {row.label}
                  </dt>
                  <dd className="flex min-w-0 flex-1 basis-44 flex-wrap items-center justify-between gap-sm">
                    <span
                      className={`min-w-0 flex-1 text-body-sm text-on-editor select-all ${
                        row.monospace ? 'font-mono break-all' : 'break-words'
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
          </div>

          {output.listItems && output.listItems.length > 0 && (
            <div className="rounded-md border border-border bg-surface-secondary">
              <div className="border-b border-border px-md py-xs text-label-md text-on-surface">
                {output.listTitle ?? 'Upcoming executions'}
              </div>
              <ol className="divide-y divide-border bg-editor px-md py-xs font-mono text-mono-sm text-on-editor">
                {output.listItems.map((item, idx) => (
                  <li key={`${idx}-${item}`} className="py-xs break-all">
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
