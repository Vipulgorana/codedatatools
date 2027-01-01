import { useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { buttonClass, fieldClass } from '../../components/ui/variants';
import {
  DEFAULT_COST,
  MAX_COST,
  MIN_COST,
  type BcryptData,
  type BcryptOptions,
  type BcryptPrefix,
} from '../../engines/bcrypt';
import { formatDuration } from '../../workspace/format';
import { createRunner, fromWebWorker } from '../../workspace/runner';
import { copyToClipboard } from '../../workspace/deliver';
import { Select } from './OptionsBar';
import { Announcer, Message, ToolbarButton, WorkspaceFooter } from './parts';

type Outcome =
  { ok: true; data: BcryptData; warning: string; time: string } | { ok: false; message: string };

function Field(props: { label: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-xs">
      <label htmlFor={id} className="text-label-md">
        {props.label}
      </label>
      {props.children(id)}
    </div>
  );
}

export function BcryptGenerator({ name }: { name: string; sample: string; slug: string }) {
  const [password, setPassword] = useState('');
  const [cost, setCost] = useState(DEFAULT_COST);
  const [prefix, setPrefix] = useState<BcryptPrefix>('2b');
  const [made, setMade] = useState<Outcome | null>(null);
  const [known, setKnown] = useState('');
  const [hash, setHash] = useState('');
  const [checked, setChecked] = useState<Outcome | null>(null);
  const [busy, setBusy] = useState<'make' | 'check' | null>(null);
  const [part, setPart] = useState(0);
  const [note, setNote] = useState('');

  const runner = useMemo(
    () =>
      createRunner({
        createWorker: () =>
          fromWebWorker(
            new Worker(new URL('../../engines/bcrypt/worker.ts', import.meta.url), {
              type: 'module',
            }),
          ),
        workerThresholdBytes: 0,
        timeoutMs: 120_000,
      }),
    [],
  );
  useEffect(() => () => runner.cancel(), [runner]);

  const run = async (kind: 'make' | 'check', text: string, options: BcryptOptions) => {
    if (busy) return;
    setBusy(kind);
    setPart(0);
    setNote('');
    const outcome = await runner.run(text, options, {
      inputBytes: 1,
      onProgress: (done, total) => setPart(done / total),
    }).promise;
    setBusy(null);
    if (outcome.kind === 'cancelled') return;
    const show = kind === 'make' ? setMade : setChecked;
    if (outcome.kind === 'failed') return show({ ok: false, message: outcome.message });
    const { result } = outcome;
    if (!result.ok)
      return show({ ok: false, message: result.diagnostics[0]?.message ?? 'It did not work.' });
    const data = result.data as BcryptData;
    show({
      ok: true,
      data,
      warning: result.diagnostics[0]?.message ?? '',
      time: formatDuration(outcome.durationMs),
    });
    setNote(
      kind === 'make'
        ? 'The hash is ready.'
        : data.matches
          ? 'The password matches the hash.'
          : 'The password does not match the hash.',
    );
  };
  const make = () =>
    void run('make', password, { cost, prefix, salt: crypto.getRandomValues(new Uint8Array(16)) });
  const check = () => void run('check', known, { hash });
  const copy = async (text: string) => {
    try {
      await copyToClipboard(text);
      setNote('Copied the hash.');
    } catch {
      setNote('Your browser blocked copying. Select the hash and copy it by hand.');
    }
  };
  const progress = (kind: 'make' | 'check') =>
    busy === kind && (
      <div className="flex flex-wrap items-center gap-md">
        <progress className="h-2 min-w-40 flex-1 accent-primary" max={1} value={part}>
          {Math.round(part * 100)}%
        </progress>
        <button
          type="button"
          className={buttonClass('ghost', 'md')}
          onClick={() => runner.cancel()}
        >
          Cancel
        </button>
      </div>
    );

  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={busy ? 'processing' : made?.ok ? 'success' : made ? 'invalid' : 'empty'}
    >
      <div className="grid overflow-hidden rounded-md border border-border bg-surface-secondary lg:grid-cols-2">
        <form
          className="flex min-w-0 flex-col gap-md p-md lg:p-lg"
          aria-label="Make a hash"
          onSubmit={(e) => {
            e.preventDefault();
            make();
          }}
        >
          <Field label="Password">
            {(id) => (
              <input
                id={id}
                type="text"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                className={`${fieldClass} min-h-control-md font-mono`}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setMade(null);
                }}
              />
            )}
          </Field>
          <div className="grid gap-md sm:grid-cols-2">
            <Field label="Cost">
              {(id) => (
                <Select
                  id={id}
                  className="min-h-control-md w-full"
                  value={cost}
                  onChange={(e) => {
                    setCost(Number(e.target.value));
                    setMade(null);
                  }}
                >
                  {Array.from({ length: MAX_COST - MIN_COST + 1 }, (_, i) => i + MIN_COST).map(
                    (value) => (
                      <option key={value} value={value}>
                        {`${value} (${(2 ** value).toLocaleString('en-US')} rounds)`}
                      </option>
                    ),
                  )}
                </Select>
              )}
            </Field>
            <Field label="Prefix">
              {(id) => (
                <Select
                  id={id}
                  className="min-h-control-md w-full"
                  value={prefix}
                  onChange={(e) => {
                    setPrefix(e.target.value as BcryptPrefix);
                    setMade(null);
                  }}
                >
                  <option value="2b">$2b$ (current)</option>
                  <option value="2y">$2y$ (PHP, Apache)</option>
                  <option value="2a">$2a$ (older libraries)</option>
                </Select>
              )}
            </Field>
          </div>
          <button
            type="submit"
            data-action="process"
            className={buttonClass('primary', 'md')}
            aria-disabled={busy ? 'true' : undefined}
          >
            Make hash
          </button>
          {progress('make')}
          {made?.ok && (
            <div className="flex flex-col gap-sm" data-panel="output">
              <output className="block rounded-md border border-border bg-editor p-md font-mono text-mono-md [overflow-wrap:anywhere] text-on-editor select-all">
                {made.data.hash}
              </output>
              <div className="flex flex-wrap items-center justify-between gap-sm">
                <span className="text-body-sm text-on-surface-secondary">
                  Took {made.time} here
                </span>
                <ToolbarButton
                  icon="content_copy"
                  variant="secondary"
                  onClick={() => void copy(made.data.hash)}
                >
                  Copy hash
                </ToolbarButton>
              </div>
              {made.warning && <Message tone="warning" title={made.warning} />}
            </div>
          )}
          {made && !made.ok && <Message tone="error" role="alert" title={made.message} />}
        </form>

        <form
          className="flex min-w-0 flex-col gap-md border-border bg-surface p-md max-lg:border-t lg:border-l lg:p-lg"
          aria-label="Check a password"
          onSubmit={(e) => {
            e.preventDefault();
            check();
          }}
        >
          <Field label="Password to check">
            {(id) => (
              <input
                id={id}
                type="text"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                className={`${fieldClass} min-h-control-md font-mono`}
                value={known}
                onChange={(e) => {
                  setKnown(e.target.value);
                  setChecked(null);
                }}
              />
            )}
          </Field>
          <Field label="Hash">
            {(id) => (
              <input
                id={id}
                type="text"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                placeholder="$2b$12$…"
                className={`${fieldClass} min-h-control-md font-mono`}
                value={hash}
                onChange={(e) => {
                  setHash(e.target.value);
                  setChecked(null);
                }}
              />
            )}
          </Field>
          <button
            type="submit"
            className={buttonClass('secondary', 'md')}
            aria-disabled={busy ? 'true' : undefined}
          >
            Check password
          </button>
          {progress('check')}
          {checked?.ok && (
            <Message
              tone={checked.data.matches ? 'success' : 'warning'}
              title={
                checked.data.matches
                  ? 'The password matches this hash.'
                  : 'The password does not match this hash.'
              }
            >
              {checked.warning}
            </Message>
          )}
          {checked && !checked.ok && <Message tone="error" role="alert" title={checked.message} />}
        </form>
      </div>
      <Announcer message={note} />
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
