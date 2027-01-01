import { useEffect, useId, useState } from 'react';
import { buttonClass, fieldClass } from '../../components/ui/variants';
import { engine, localInput, type DiscordData } from '../../engines/discord-timestamp';
import { copyToClipboard } from '../../workspace/deliver';
import { Icon } from './Icon';
import { Announcer, Message, WorkspaceFooter } from './parts';
import { TimeZoneField } from './TimeZoneField';
import { localZone } from './timeZones';

const HOUR = 3_600_000;
const STEPS = [
  { label: 'Now', add: 0 },
  { label: 'In 1 hour', add: HOUR },
  { label: 'Tomorrow', add: 24 * HOUR },
  { label: 'In a week', add: 7 * 24 * HOUR },
];
const zoneName = (value: string) => (value === 'local' ? localZone() : value);

export function DiscordTimestamp({ name }: { name: string; sample: string; slug: string }) {
  const id = useId();
  const [zone, setZone] = useState('local');
  const [now, setNow] = useState(() => Date.now());
  const [when, setWhen] = useState(() => localInput(Date.now() + HOUR, localZone()));
  const [copied, setCopied] = useState('');
  const [note, setNote] = useState('');
  // "in 5 minutes" has to stay true while the page is open.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10_000);
    return () => clearInterval(timer);
  }, []);

  const result = engine(
    when,
    { timeZone: zoneName(zone), now, locale: navigator.language },
    { progress: () => undefined },
  );
  const data = result.ok ? (result.data as DiscordData) : null;
  const message = result.diagnostics[0];

  const copy = async (code: string) => {
    try {
      await copyToClipboard(code);
      setCopied(code);
      setNote(`Copied ${code}`);
    } catch {
      setCopied('');
      setNote('Your browser blocked copying. Allow the clipboard for this site and try again.');
    }
  };

  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={data ? 'success' : 'invalid'}
    >
      <div className="rounded-md border border-border bg-surface-secondary">
        <div className="flex flex-col gap-md border-b border-border p-md">
          <div className="grid gap-md sm:grid-cols-2">
            <div className="flex flex-col gap-xs">
              <label htmlFor={id} className="text-label-md text-on-surface-secondary">
                Date and time
              </label>
              <input
                id={id}
                type="datetime-local"
                className={`${fieldClass} min-h-control-md`}
                value={when}
                onChange={(e) => setWhen(e.target.value)}
              />
            </div>
            <TimeZoneField id={`${id}-zone`} label="Time zone" value={zone} onChange={setZone} />
          </div>
          <div className="flex flex-wrap gap-xs">
            {STEPS.map((step) => (
              <button
                key={step.label}
                type="button"
                className={buttonClass('secondary', 'sm')}
                onClick={() => {
                  setNow(Date.now());
                  setWhen(localInput(Date.now() + step.add, zoneName(zone)));
                }}
              >
                {step.label}
              </button>
            ))}
          </div>
          {message && (
            <Message tone={message.severity === 'error' ? 'error' : 'warning'}>
              {message.message}
            </Message>
          )}
        </div>
        {data && (
          <ul className="divide-y divide-border rounded-b-md bg-surface">
            {data.rows.map((row) => (
              <li
                key={row.id}
                data-style={row.id}
                className="flex flex-wrap items-center gap-x-md gap-y-xs px-md py-sm"
              >
                <span className="min-w-[min(100%,16rem)] flex-1">
                  <span className="block text-body-md">{row.preview}</span>
                  <span className="block text-body-sm text-on-surface-secondary">{row.label}</span>
                </span>
                <code className="font-mono text-mono-sm">{row.code}</code>
                <button
                  type="button"
                  className={buttonClass('secondary', 'md')}
                  aria-label={`Copy ${row.label.toLowerCase()}`}
                  onClick={() => void copy(row.code)}
                >
                  <Icon name={copied === row.code ? 'check_circle' : 'content_copy'} size={16} />
                  Copy
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Announcer message={note} />
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
