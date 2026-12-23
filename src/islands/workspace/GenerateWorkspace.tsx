/**
 * Reusable options-driven generator workspace (`template: 'generate'`).
 * Zero input editor, browser-local Web Crypto execution (nothing persisted, logged, or sent),
 * individual row + bulk copy/download, and accessible status/error announcements.
 */
import { useState } from 'react';
import { badgeTones, buttonClass } from '../../components/ui/variants';
import type { IconName } from '../../icons/material-symbols';
import { formatBytes } from '../../workspace/format';
import { utf8ByteLength } from '../../workspace/utf8';
import { Icon } from './Icon';
import { Announcer, Message, StatusRegion, ToolbarButton, WorkspaceFooter } from './parts';

export type GenerateOptionValue = string | number | boolean;
export type GenerateOptionValues = Record<string, GenerateOptionValue>;

export type GenerateOptionField =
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
      step?: number;
    }
  | {
      type: 'checkbox';
      id: string;
      label: string;
      default: boolean;
    }
  | {
      type: 'text';
      id: string;
      label: string;
      default: string;
      placeholder?: string;
    };

export interface GenerateRunOutput {
  ok: true;
  items: string[];
  /** Optional summary badges (e.g. entropy bits / charset pool size). */
  metrics?: { label: string; value: string }[] | undefined;
  warning?: string | undefined;
}

export interface GenerateRunError {
  ok: false;
  message: string;
}

export interface GenerateWorkspaceConfig {
  toolName: string;
  processLabel: string;
  processIcon: IconName;
  outputLabel: string;
  downloadName: string;
  securityNote?: string;
  options: readonly GenerateOptionField[];
  generate: (values: GenerateOptionValues) => GenerateRunOutput | GenerateRunError;
}

function buildDefaults(fields: readonly GenerateOptionField[]): GenerateOptionValues {
  const init: GenerateOptionValues = {};
  for (const f of fields) init[f.id] = f.default;
  return init;
}

export function GenerateWorkspace({ config }: { config: GenerateWorkspaceConfig }) {
  const [values, setValues] = useState<GenerateOptionValues>(() => buildDefaults(config.options));
  const [initialResult] = useState(() => config.generate(values));
  const [items, setItems] = useState<string[]>(() => (initialResult.ok ? initialResult.items : []));
  const [metrics, setMetrics] = useState<{ label: string; value: string }[]>(() =>
    initialResult.ok ? (initialResult.metrics ?? []) : [],
  );
  const [warning, setWarning] = useState<string | null>(() =>
    initialResult.ok ? (initialResult.warning ?? null) : null,
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(() =>
    initialResult.ok ? null : initialResult.message,
  );
  const [status, setStatus] = useState<'empty' | 'success' | 'invalid'>(() =>
    initialResult.ok ? 'success' : 'invalid',
  );
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [runs, setRuns] = useState(0);
  const [copiedRow, setCopiedRow] = useState<number | null>(null);

  function executeGenerate(nextValues: GenerateOptionValues) {
    setRuns((n) => n + 1);
    setCopyFeedback(null);
    setCopiedRow(null);
    const res = config.generate(nextValues);
    if (!res.ok) {
      setStatus('invalid');
      setErrorMsg(res.message);
      setItems([]);
      setMetrics([]);
      setWarning(null);
      return;
    }
    setStatus('success');
    setErrorMsg(null);
    setItems(res.items);
    setMetrics(res.metrics ?? []);
    setWarning(res.warning ?? null);
  }

  function updateField(id: string, value: GenerateOptionValue, regenerateNow = true) {
    const next = { ...values, [id]: value };
    setValues(next);
    if (regenerateNow) executeGenerate(next);
  }

  async function copyText(text: string, label: string, rowIdx: number | null) {
    if (!navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedRow(rowIdx);
      setCopyFeedback(label);
    } catch {
      setCopyFeedback('Clipboard unavailable in this browser context.');
    }
  }

  function handleDownload() {
    if (items.length === 0) return;
    const blob = new Blob([items.join('\n') + '\n'], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = config.downloadName;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function handleClear() {
    setItems([]);
    setMetrics([]);
    setWarning(null);
    setErrorMsg(null);
    setCopyFeedback(null);
    setCopiedRow(null);
    setStatus('empty');
  }

  const totalText = items.join('\n');
  const totalBytes = items.length > 0 ? utf8ByteLength(totalText) : 0;

  return (
    <section
      aria-label={`${config.toolName} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={status}
    >
      <div
        role="group"
        aria-label="Generator actions"
        className="flex flex-wrap items-center gap-sm rounded-md border border-border bg-surface-secondary p-sm"
      >
        <button
          type="button"
          className={buttonClass('primary', 'md')}
          onClick={() => executeGenerate(values)}
          data-action="process"
        >
          <Icon name={config.processIcon} size={18} />
          {config.processLabel}
        </button>

        <ToolbarButton
          icon="content_copy"
          disabled={items.length === 0}
          reason="no generated items yet"
          onClick={() =>
            void copyText(
              totalText,
              `Copied ${items.length} item${items.length === 1 ? '' : 's'}`,
              null,
            )
          }
        >
          Copy all
        </ToolbarButton>

        <ToolbarButton
          icon="download"
          disabled={items.length === 0}
          reason="no generated items yet"
          onClick={handleDownload}
        >
          Download
        </ToolbarButton>

        <ToolbarButton
          icon="delete"
          disabled={items.length === 0 && !errorMsg}
          reason="output already cleared"
          onClick={handleClear}
        >
          Clear
        </ToolbarButton>
      </div>

      <fieldset className="grid grid-cols-1 gap-md rounded-md border border-border bg-surface-secondary p-md sm:grid-cols-2 lg:grid-cols-3">
        <legend className="px-xs text-label-md text-on-surface-secondary">Options</legend>
        {config.options.map((field) => {
          const val = values[field.id] ?? field.default;
          if (field.type === 'checkbox') {
            return (
              <label
                key={field.id}
                className="inline-flex min-h-control-md cursor-pointer items-center self-end gap-sm rounded-base border border-border-input bg-surface px-md py-xs text-label-md text-on-surface select-none"
              >
                <input
                  type="checkbox"
                  className="size-4 shrink-0"
                  checked={Boolean(val)}
                  onChange={(e) => updateField(field.id, e.target.checked)}
                />
                <span>{field.label}</span>
              </label>
            );
          }
          if (field.type === 'select') {
            return (
              <label key={field.id} className="flex flex-col gap-xs text-label-md text-on-surface">
                <span className="text-on-surface-secondary">{field.label}</span>
                <select
                  className="min-h-control-md rounded-base border border-border-input bg-surface px-md py-xs text-body-sm text-on-surface"
                  value={String(val)}
                  onChange={(e) => updateField(field.id, e.target.value)}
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
          if (field.type === 'number') {
            return (
              <label key={field.id} className="flex flex-col gap-xs text-label-md text-on-surface">
                <span className="text-on-surface-secondary">
                  {field.label} ({field.min}–{field.max})
                </span>
                <input
                  type="number"
                  min={field.min}
                  max={field.max}
                  step={field.step ?? 1}
                  className="min-h-control-md rounded-base border border-border-input bg-surface px-md py-xs font-mono text-body-sm text-on-surface tabular-nums"
                  value={Number(val)}
                  onChange={(e) => {
                    const parsed = Number.parseInt(e.target.value, 10);
                    updateField(field.id, Number.isNaN(parsed) ? field.min : parsed, true);
                  }}
                />
              </label>
            );
          }
          return (
            <label
              key={field.id}
              className="flex flex-col gap-xs text-label-md text-on-surface sm:col-span-2 lg:col-span-3"
            >
              <span className="text-on-surface-secondary">{field.label}</span>
              <input
                type="text"
                className="min-h-control-md rounded-base border border-border-input bg-surface px-md py-xs font-mono text-body-sm text-on-surface"
                value={String(val)}
                placeholder={field.placeholder}
                onChange={(e) => updateField(field.id, e.target.value)}
              />
            </label>
          );
        })}
      </fieldset>

      {errorMsg && <Message tone="error" role="alert" title={errorMsg} />}
      <StatusRegion>
        {!errorMsg && warning && <Message tone="warning" title={warning} />}
      </StatusRegion>
      <Announcer
        message={
          copyFeedback ??
          // The trailing space alternates so that generating the same number again is announced again.
          (items.length > 0
            ? `Generated ${items.length} item${items.length === 1 ? '' : 's'}${runs % 2 ? '\u00a0' : ''}`
            : '')
        }
      />
      {!errorMsg && config.securityNote && (
        <p className="flex items-start gap-xs rounded-base border border-border bg-surface-secondary px-md py-xs text-body-sm text-on-surface-secondary">
          <Icon name="info" size={16} className="mt-0.5 shrink-0" />
          <span>{config.securityNote}</span>
        </p>
      )}

      {(metrics.length > 0 || items.length > 0) && (
        <div className="flex flex-wrap items-center gap-md rounded-md border border-border bg-surface-secondary px-md py-xs text-mono-sm text-on-surface-secondary">
          <span className={`rounded-sm border px-xs py-0.5 text-label-sm ${badgeTones.success}`}>
            Generated {items.length} item{items.length === 1 ? '' : 's'}
          </span>
          <span className="font-mono tabular-nums">{formatBytes(totalBytes)}</span>
          {metrics.map((m) => (
            <span key={m.label} className="font-mono tabular-nums" data-generate-metric={m.label}>
              {m.label}: <strong className="text-on-surface">{m.value}</strong>
            </span>
          ))}
          {copyFeedback && (
            <span className="ml-auto text-label-md text-primary">{copyFeedback}</span>
          )}
        </div>
      )}

      <div className="flex flex-col rounded-md border border-border bg-editor" data-panel="output">
        <div className="flex items-center justify-between rounded-t-md border-b border-border bg-surface-secondary px-md py-xs">
          <span className="text-label-md text-on-surface">{config.outputLabel}</span>
          <span className="font-mono text-mono-sm text-on-surface-muted tabular-nums">
            {items.length} {items.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>
        {items.length === 0 ? (
          <p className="p-md font-mono text-mono-sm text-on-surface-muted">
            Click {config.processLabel} to generate local output.
          </p>
        ) : (
          <ul
            aria-label={config.outputLabel}
            className="flex max-h-[360px] flex-col divide-y divide-border overflow-y-auto"
          >
            {items.map((item, idx) => (
              <li
                key={`${idx}-${item.slice(0, 12)}`}
                className="flex items-center justify-between gap-sm px-md py-xs hover:bg-surface-secondary/60"
              >
                <code className="min-w-0 flex-1 [overflow-wrap:anywhere] font-mono text-mono-sm text-on-editor select-all">
                  {item}
                </code>
                <button
                  type="button"
                  className={buttonClass('ghost', 'sm')}
                  aria-label={copiedRow === idx ? `Copied item ${idx + 1}` : `Copy item ${idx + 1}`}
                  onClick={() => void copyText(item, `Copied item ${idx + 1}`, idx)}
                >
                  <Icon name={copiedRow === idx ? 'check_circle' : 'content_copy'} size={16} />
                  <span className="max-sm:sr-only">{copiedRow === idx ? 'Copied' : 'Copy'}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
