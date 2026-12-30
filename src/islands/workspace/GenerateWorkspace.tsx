/**
 * Reusable options-driven generator workspace (`template: 'generate'`).
 * Zero input editor, browser-local Web Crypto execution (nothing persisted, logged, or sent),
 * individual row + bulk copy/download, and accessible status/error announcements.
 */
import { useState } from 'react';
import { buttonClass } from '../../components/ui/variants';
import type { IconName } from '../../icons/material-symbols';
import { recallOptions, rememberOptions } from '../../workspace/remembered-options';
import { useMediaQuery } from './hooks';
import { Icon } from './Icon';
import {
  OptionsBar,
  OptionsPanel,
  PANEL_MIN_OPTIONS,
  ResetOptions,
  SettingsSheet,
  type OptionField,
} from './OptionsBar';
import { Announcer, Message, StatusRegion, ToolbarButton, WorkspaceFooter } from './parts';

export type GenerateOptionValue = string | number | boolean;
export type GenerateOptionValues = Record<string, GenerateOptionValue>;

export type GenerateOptionField = OptionField;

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
  /** Between items when all are copied or downloaded; default: a line break. */
  separator?: string;
  /** Shows items as running text instead of code. */
  prose?: boolean;
  /**
   * Tool ID under which the browser keeps the settings. Left out for secrets, whose length and
   * characters are better not written down.
   */
  rememberAs?: string;
  options: readonly GenerateOptionField[];
  /** Hides options that do nothing with the current choices. */
  isShown?: (optionId: string, values: GenerateOptionValues) => boolean;
  generate: (values: GenerateOptionValues) => GenerateRunOutput | GenerateRunError;
}

function buildDefaults(fields: readonly GenerateOptionField[]): GenerateOptionValues {
  const init: GenerateOptionValues = {};
  for (const f of fields) init[f.id] = f.default;
  return init;
}

export function GenerateWorkspace({ config }: { config: GenerateWorkspaceConfig }) {
  const [values, setValues] = useState<GenerateOptionValues>(() =>
    recallOptions(config.rememberAs, config.options),
  );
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
  const isDesktop = useMediaQuery('(min-width: 1024px)');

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
    rememberOptions(config.rememberAs, config.options, next);
    if (regenerateNow) executeGenerate(next);
  }

  async function copyText(text: string, label: string, rowIdx: number | null) {
    if (!navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedRow(rowIdx);
      setCopyFeedback(label);
    } catch {
      setCopyFeedback(
        'The browser blocked copying. Select the text and copy it with the keyboard.',
      );
    }
  }

  function handleDownload() {
    if (items.length === 0) return;
    const blob = new Blob([totalText + '\n'], { type: 'text/plain;charset=utf-8' });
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

  const resetOptions = () => {
    const next = buildDefaults(config.options);
    setValues(next);
    rememberOptions(config.rememberAs, config.options, next);
    executeGenerate(next);
  };
  const shown = config.options.filter((o) => config.isShown?.(o.id, values) ?? true);
  const optionProps = { options: shown, values, onChange: updateField };
  const hasPanel = isDesktop && shown.length >= PANEL_MIN_OPTIONS;
  const totalText = items.join(config.separator ?? '\n');

  return (
    <section
      aria-label={`${config.toolName} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={status}
    >
      <div className="cdt-card">
        <div
          role="group"
          aria-label="Generator actions"
          className="flex flex-wrap items-center gap-sm rounded-md border border-border bg-surface-secondary p-sm"
        >
          <button
            type="button"
            className={`${buttonClass('primary', 'md')} max-sm:grow`}
            onClick={() => executeGenerate(values)}
            data-action="process"
          >
            <Icon name={config.processIcon} size={18} />
            {config.processLabel}
          </button>

          <ToolbarButton
            variant="secondary"
            iconOnPhone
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
            variant="secondary"
            iconOnPhone
            icon="download"
            disabled={items.length === 0}
            reason="no generated items yet"
            onClick={handleDownload}
          >
            Download
          </ToolbarButton>

          <ToolbarButton
            iconOnPhone
            variant="danger"
            icon="delete"
            disabled={items.length === 0 && !errorMsg}
            reason="output already cleared"
            onClick={handleClear}
          >
            Clear
          </ToolbarButton>
          {isDesktop && !hasPanel && (
            <span className="ml-auto">
              <ResetOptions options={config.options} values={values} onReset={resetOptions} />
            </span>
          )}
        </div>

        {!hasPanel && (
          <div className="bg-surface-secondary">
            {isDesktop ? (
              <OptionsBar {...optionProps} />
            ) : (
              <SettingsSheet {...optionProps} onReset={resetOptions} />
            )}
          </div>
        )}

        <div className="flex">
          <div className="cdt-stack">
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
              <p className="flex items-start gap-xs rounded-md border border-border bg-surface-secondary px-md py-xs text-body-sm text-on-surface-secondary">
                <Icon name="info" size={16} className="mt-0.5 shrink-0" />
                <span>{config.securityNote}</span>
              </p>
            )}

            <div className="flex flex-1 flex-col bg-editor" data-panel="output">
              <div className="flex items-center justify-between rounded-t-md border-b border-border bg-surface-secondary px-md py-xs">
                <span className="text-label-md text-on-surface">{config.outputLabel}</span>
                <span className="flex flex-wrap gap-x-md text-body-sm text-on-surface-secondary tabular-nums">
                  {copyFeedback ? (
                    <span className="text-primary">{copyFeedback}</span>
                  ) : (
                    metrics.map((m) => (
                      <span key={m.label} data-generate-metric={m.label}>
                        {m.label}: {m.value}
                      </span>
                    ))
                  )}
                </span>
              </div>
              {items.length === 0 ? (
                <p className="p-md text-body-sm text-on-surface-muted">
                  Select {config.processLabel} for new ones.
                </p>
              ) : (
                <ul
                  aria-label={config.outputLabel}
                  className="flex max-h-[360px] flex-col lg:max-h-[max(180px,calc(100dvh-23.5rem))] divide-y divide-border overflow-y-auto"
                >
                  {items.map((item, idx) => (
                    <li
                      key={`${idx}-${item.slice(0, 12)}`}
                      className="flex items-center justify-between gap-sm px-md py-xs hover:bg-surface-secondary/60"
                    >
                      {config.prose ? (
                        <p className="min-w-0 flex-1 text-body-sm wrap-anywhere text-on-editor">
                          {item}
                        </p>
                      ) : (
                        <code className="min-w-0 flex-1 [overflow-wrap:anywhere] font-mono text-mono-sm text-on-editor select-all">
                          {item}
                        </code>
                      )}
                      <button
                        type="button"
                        className={buttonClass('ghost', 'sm')}
                        aria-label={
                          copiedRow === idx ? `Copied item ${idx + 1}` : `Copy item ${idx + 1}`
                        }
                        onClick={() => void copyText(item, `Copied item ${idx + 1}`, idx)}
                      >
                        <Icon
                          name={copiedRow === idx ? 'check_circle' : 'content_copy'}
                          size={16}
                        />
                        <span className="max-sm:sr-only">
                          {copiedRow === idx ? 'Copied' : 'Copy'}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          {hasPanel && <OptionsPanel {...optionProps} onReset={resetOptions} />}
        </div>
      </div>

      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
