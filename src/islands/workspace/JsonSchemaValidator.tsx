import { useEffect, useMemo, useRef, useState } from 'react';
import schemaTool from '../../registry/tools/json-schema-validator';
import type {
  Draft,
  JsonSchemaOptions,
  Side,
  SidedDiagnostic,
  ValidationError,
  ValidationOutcome,
  ValidationReport,
} from '../../engines/json-schema-validate';
import { badgeTones, buttonClass } from '../../components/ui/variants';
import { checkFileSize, decodeUtf8 } from '../../workspace/files';
import { formatBytes, formatDuration } from '../../workspace/format';
import { PROVISIONAL_LIMITS, type WorkspaceLimits } from '../../workspace/limits';
import { createRunner, fromWebWorker } from '../../workspace/runner';
import { utf8ByteLength } from '../../workspace/utf8';
import { type EditorHandle } from './CodeEditor';
import { CompareEditors } from './CompareEditors';
import { useDarkMode } from './hooks';
import { Icon } from './Icon';
import { BarSelect } from './OptionsBar';
import {
  Announcer,
  focusMainAction,
  Message,
  StaleBadge,
  ToolbarButton,
  WorkspaceFooter,
} from './parts';

const AUTO_KEY = 'cdt:ws:json-schema-validator';

const SAMPLE_SCHEMA = `{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "properties": {
    "orderId": { "type": "string", "pattern": "^ORD-[0-9]{6}$" },
    "email": { "type": "string", "format": "email" },
    "items": {
      "type": "array",
      "minItems": 1,
      "items": { "$ref": "#/$defs/item" }
    }
  },
  "required": ["orderId", "email", "items"],
  "additionalProperties": false,
  "$defs": {
    "item": {
      "type": "object",
      "properties": {
        "sku": { "type": "string" },
        "quantity": { "type": "integer", "minimum": 1 }
      },
      "required": ["sku", "quantity"]
    }
  }
}`;
const SAMPLE_DATA = `{
  "orderId": "ORD-004821",
  "email": "mira.example.com",
  "items": [
    { "sku": "LAMP-02", "quantity": 2 },
    { "sku": "CABLE-5M", "quantity": "1" }
  ],
  "cupon": "WINTER"
}`;

const DRAFT_OPTIONS: readonly [Draft, string][] = [
  ['2020-12', '2020-12'],
  ['2019-09', '2019-09'],
  ['draft-07', 'Draft 7'],
  ['draft-06', 'Draft 6'],
  ['draft-04', 'Draft 4'],
];
const DRAFT_SOURCE: Record<ValidationReport['draftSource'], string> = {
  option: 'chosen above',
  $schema: 'from $schema',
  default: 'the schema names none',
};

type Status = 'empty' | 'dirty' | 'processing' | 'success' | 'invalid' | 'cancelled' | 'failed';

/** The worker is ours, but a wrong shape must not break the page. */
function isOutcome(data: unknown): data is ValidationOutcome {
  return typeof data === 'object' && data !== null && 'ok' in data;
}

/**
 * JSON Schema Validator island (`template: 'compare'`): schema on the left, JSON on the right, and
 * below them every error with links to both places. Runs only in the worker, so a slow pattern can
 * be stopped.
 */
export function JsonSchemaValidator({ name }: { name: string; sample: string; slug: string }) {
  const limits: WorkspaceLimits = { ...PROVISIONAL_LIMITS, ...schemaTool.limits };
  const [session, setSession] = useState(0);
  const dark = useDarkMode();
  const schemaRef = useRef<EditorHandle>(null);
  const dataRef = useRef<EditorHandle>(null);
  const schemaFileRef = useRef<HTMLInputElement>(null);
  const dataFileRef = useRef<HTMLInputElement>(null);

  const [draft, setDraft] = useState<'auto' | Draft>('auto');
  const [formats, setFormats] = useState(true);
  const [wrap, setWrap] = useState(true);
  const [auto, setAuto] = useState<boolean>(() => {
    try {
      return localStorage.getItem(AUTO_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [status, setStatus] = useState<Status>('empty');
  const [report, setReport] = useState<ValidationReport | null>(null);
  const [reportText, setReportText] = useState('');
  const [problems, setProblems] = useState<SidedDiagnostic[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [durationMs, setDurationMs] = useState<number | null>(null);
  const [copied, setCopied] = useState<'done' | 'blocked' | null>(null);
  const runIdRef = useRef(0);
  const timerRef = useRef<number | undefined>(undefined);

  const runner = useMemo(
    () =>
      createRunner({
        workerThresholdBytes: limits.workerThresholdBytes,
        timeoutMs: limits.timeoutMs,
        createWorker: () =>
          fromWebWorker(
            new Worker(new URL('../../engines/json-schema-validate/worker.ts', import.meta.url), {
              type: 'module',
            }),
          ),
      }),
    [limits.workerThresholdBytes, limits.timeoutMs],
  );
  useEffect(
    () => () => {
      window.clearTimeout(timerRef.current);
      runner.dispose();
    },
    [runner],
  );

  function run(changed: JsonSchemaOptions = {}) {
    window.clearTimeout(timerRef.current);
    const schemaText = schemaRef.current?.getText() ?? '';
    const dataText = dataRef.current?.getText() ?? '';
    setProblems([]);
    setMessage(null);
    setCopied(null);
    if (!schemaText.trim() || !dataText.trim()) {
      const both = !schemaText.trim() && !dataText.trim();
      setStatus(both ? 'empty' : 'invalid');
      if (!both)
        setMessage(schemaText.trim() ? 'Add the JSON to check.' : 'Add the schema to check with.');
      return;
    }
    const inputBytes = utf8ByteLength(schemaText) + utf8ByteLength(dataText);
    if (inputBytes > limits.hardBytes) {
      setStatus('failed');
      setMessage(
        `The two inputs are ${formatBytes(inputBytes)} together. The limit is ${formatBytes(limits.hardBytes)}.`,
      );
      return;
    }

    const myRun = ++runIdRef.current;
    setStatus('processing');
    const options: JsonSchemaOptions = { draft, formats, ...changed };
    void runner
      .run(JSON.stringify({ left: schemaText, right: dataText }), options, { inputBytes })
      .promise.then((outcome) => {
        if (myRun !== runIdRef.current) return;
        if (outcome.kind === 'cancelled') return setStatus('cancelled');
        if (outcome.kind === 'failed') {
          setStatus('failed');
          setMessage(outcome.message);
          return;
        }
        const { data, output = '' } = outcome.result;
        if (!isOutcome(data)) {
          setStatus('failed');
          setMessage('The check returned no result.');
        } else if (data.ok) {
          setReport(data.report);
          setReportText(output);
          setDurationMs(outcome.durationMs);
          setStatus('success');
        } else {
          setProblems(data.problems);
          setStatus('invalid');
        }
      });
  }

  function onEdit() {
    window.clearTimeout(timerRef.current);
    runner.cancel();
    runIdRef.current++;
    setStatus('dirty');
    setCopied(null);
    if (!auto) return;
    timerRef.current = window.setTimeout(() => {
      const size =
        (schemaRef.current?.getText().length ?? 0) + (dataRef.current?.getText().length ?? 0);
      if (size <= limits.softBytes) run();
    }, limits.debounceMs);
  }

  async function onUpload(target: 'left' | 'right', file: File | undefined) {
    if (!file) return;
    const tooBig = checkFileSize(file.size, limits.hardBytes);
    if (tooBig) return setMessage(tooBig.message);
    const decoded = decodeUtf8(new Uint8Array(await file.arrayBuffer()));
    if (!decoded.ok) return setMessage(decoded.message);
    setMessage(null);
    (target === 'left' ? schemaRef : dataRef).current?.setText(decoded.text);
  }

  const jump = (side: Side, offset: number) =>
    (side === 'schema' ? schemaRef : dataRef).current?.jumpTo(offset);

  async function copyReport() {
    try {
      await navigator.clipboard.writeText(reportText);
      setCopied('done');
    } catch {
      setCopied('blocked');
    }
  }

  // The report stays visible after an edit, so it must say when it is out of date.
  const stale = report !== null && status !== 'success';
  const countText = report
    ? `${report.errors.length}${report.truncated ? '+' : ''} ${report.errors.length === 1 ? 'error' : 'errors'}`
    : '';
  const copyText =
    copied === 'done' ? 'Report copied.' : copied ? 'The browser blocked the clipboard.' : '';
  const announcement = stale
    ? 'The result is out of date'
    : report
      ? `${report.valid ? 'Valid. The JSON matches the schema' : `Not valid. ${countText}`}. ${copyText}`.trim()
      : '';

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
          aria-label="Validation controls"
          className="flex flex-wrap items-center gap-sm rounded-md border border-border bg-surface-secondary p-sm"
        >
          <button
            type="button"
            className={buttonClass('primary', 'md')}
            onClick={() => status !== 'processing' && run()}
            aria-disabled={status === 'processing' ? 'true' : undefined}
            data-action="process"
          >
            <Icon name="check_circle" size={18} />
            {status === 'processing' ? 'Validating…' : 'Validate'}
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
              Cancel
            </button>
          )}
          <BarSelect
            label="Version"
            value={draft}
            onChange={(picked) => {
              const next = picked as 'auto' | Draft;
              setDraft(next);
              if (status === 'success' || status === 'invalid') run({ draft: next });
            }}
          >
            <option value="auto">Auto ($schema)</option>
            {DRAFT_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </BarSelect>
          <label className="inline-flex min-h-control cursor-pointer items-center gap-sm rounded-base border border-border-input bg-surface px-md text-label-md text-on-surface select-none">
            <input
              type="checkbox"
              className="cdt-switch"
              checked={formats}
              onChange={(e) => {
                setFormats(e.target.checked);
                if (status === 'success') run({ formats: e.target.checked });
              }}
            />
            <span>Check formats</span>
          </label>
          <label className="inline-flex min-h-control cursor-pointer items-center gap-sm rounded-base border border-border-input bg-surface px-md text-label-md text-on-surface select-none">
            <input
              type="checkbox"
              className="cdt-switch"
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
            <span>Auto-validate</span>
          </label>
          <button
            type="button"
            className={`${buttonClass('secondary', 'sm')} ml-auto`}
            onClick={() => {
              schemaRef.current?.setText(SAMPLE_SCHEMA);
              dataRef.current?.setText(SAMPLE_DATA);
            }}
          >
            Sample
          </button>
          <button
            type="button"
            className={buttonClass('secondary', 'sm')}
            onClick={() => {
              window.clearTimeout(timerRef.current);
              runner.cancel();
              runIdRef.current++;
              setReport(null);
              setProblems([]);
              setMessage(null);
              setCopied(null);
              setDraft('auto');
              setFormats(true);
              setStatus('empty');
              setSession((s) => s + 1);
              focusMainAction();
            }}
          >
            Reset
          </button>
        </div>

        <Announcer message={announcement} />

        {message && (
          <div
            role="alert"
            className={`rounded-md border px-md py-sm text-body-sm ${badgeTones.error}`}
          >
            {message}
          </div>
        )}
        {problems.length > 0 && (
          <Message tone="error" role="alert" title="The check could not run">
            <ProblemList problems={problems} onJump={jump} />
          </Message>
        )}

        <CompareEditors
          leftRef={schemaRef}
          rightRef={dataRef}
          leftFileRef={schemaFileRef}
          rightFileRef={dataFileRef}
          leftLabel="JSON Schema"
          rightLabel="JSON to check"
          leftName={schemaTool.inputNames.left}
          rightName={schemaTool.inputNames.right}
          leftUploadAriaLabel="Upload Schema file"
          rightUploadAriaLabel="Upload JSON file"
          leftPlaceholder="Paste a JSON Schema…"
          rightPlaceholder="Paste the JSON to check…"
          accept=".json,application/json,application/schema+json,text/plain"
          language="json"
          wrap={wrap}
          dark={dark}
          highlightMaxChars={limits.highlightMaxChars}
          onToggleWrap={() => setWrap((w) => !w)}
          onUpload={(target, file) => void onUpload(target, file)}
          onChange={onEdit}
          onSubmit={() => run()}
        />

        {report && (
          <div
            className="flex flex-col gap-sm rounded-md border border-border bg-surface-secondary p-md"
            data-schema-report
            data-valid={report.valid ? 'true' : 'false'}
          >
            <div className="flex flex-wrap items-center gap-md">
              {stale && <StaleBadge />}
              <span
                className={`inline-flex items-center gap-xs rounded-sm border px-sm py-0.5 text-label-md ${badgeTones[report.valid ? 'success' : 'error']}`}
              >
                <Icon name={report.valid ? 'check_circle' : 'error'} size={16} />
                {report.valid ? 'Valid' : `Not valid: ${countText}`}
              </span>
              <span className="text-body-sm text-on-surface-secondary">
                Version {DRAFT_OPTIONS.find(([value]) => value === report.draft)?.[1].toLowerCase()}{' '}
                ({DRAFT_SOURCE[report.draftSource]})
                {durationMs !== null ? ` · ${formatDuration(durationMs)}` : ''}
              </span>
              <div className="ml-auto flex items-center gap-sm">
                {copyText && (
                  <span className="text-body-sm text-on-surface-secondary">{copyText}</span>
                )}
                <ToolbarButton
                  icon="content_copy"
                  variant="secondary"
                  disabled={stale}
                  reason="the result is out of date"
                  onClick={() => void copyReport()}
                >
                  Copy report
                </ToolbarButton>
              </div>
            </div>

            {report.valid ? (
              <p className="text-body-md text-on-surface-secondary">The JSON matches the schema.</p>
            ) : (
              <ol
                className={`flex max-h-[420px] flex-col gap-xs overflow-y-auto ${stale ? 'grayscale' : ''}`}
                aria-label="Validation errors"
              >
                {report.errors.map((error, i) => (
                  <ErrorRow key={i} error={error} onJump={jump} />
                ))}
              </ol>
            )}

            {report.notes.length > 0 && (
              <div className={`rounded-base border px-md py-sm ${badgeTones.warning}`}>
                <p className="text-title-md">Notes</p>
                <ProblemList problems={report.notes} onJump={jump} />
              </div>
            )}
          </div>
        )}
      </div>

      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}

const linkClass =
  'cursor-pointer text-left underline underline-offset-2 hover:no-underline min-h-6';

function ProblemList(props: {
  problems: SidedDiagnostic[];
  onJump: (side: Side, offset: number) => void;
}) {
  return (
    <ul className="flex flex-col gap-xs text-body-sm">
      {props.problems.map((p, i) => (
        <li key={i} className="wrap-anywhere">
          {p.message}{' '}
          {p.code !== 'SCHEMA_ERRORS_TRUNCATED' && (
            <button
              type="button"
              className={linkClass}
              onClick={() => props.onJump(p.side, p.offset)}
            >
              Go to {p.side === 'schema' ? 'schema' : 'JSON'} line {p.line}, column {p.column}
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

function ErrorRow(props: { error: ValidationError; onJump: (side: Side, offset: number) => void }) {
  const { error, onJump } = props;
  return (
    <li
      className="flex flex-col gap-xs rounded-base border border-border bg-surface p-sm"
      data-keyword={error.keyword}
    >
      <div className="flex flex-wrap items-start justify-between gap-sm">
        <div className="min-w-[min(100%,16rem)] flex-1">
          <p className="font-mono text-mono-sm font-semibold wrap-anywhere text-on-surface">
            {error.path}
          </p>
          <p className="text-body-md wrap-anywhere text-on-surface">{error.message}</p>
        </div>
        <div className="flex flex-wrap gap-xs">
          <button
            type="button"
            className={buttonClass('secondary', 'sm')}
            onClick={() => onJump('data', error.data.offset)}
          >
            JSON line {error.data.line}
          </button>
          <button
            type="button"
            className={buttonClass('secondary', 'sm')}
            onClick={() => onJump('schema', error.schema.offset)}
          >
            Schema line {error.schema.line}
          </button>
        </div>
      </div>
      <p className="font-mono text-mono-sm wrap-anywhere text-on-surface-secondary">
        Rule: {error.rule}
      </p>
      {error.options && error.options.length > 0 && <OptionList options={error.options} />}
    </li>
  );
}

function OptionList({ options }: { options: NonNullable<ValidationError['options']> }) {
  return (
    <ul className="flex flex-col gap-xs border-l-2 border-border pl-md text-body-sm">
      {options.map((option, i) => (
        <li key={i}>
          <span className="font-mono text-mono-sm wrap-anywhere text-on-surface-secondary">
            {option.rule}
          </span>
          <ul className="list-disc pl-lg text-on-surface">
            {option.errors.map((e, j) => (
              <li key={j} className="wrap-anywhere">
                <span className="font-mono text-mono-sm">{e.path}</span>: {e.message}
                {e.options && e.options.length > 0 && <OptionList options={e.options} />}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}
