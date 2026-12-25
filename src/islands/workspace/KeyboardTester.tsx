import { useState, type KeyboardEvent } from 'react';
import { ROWS } from '../../engines/keyboard-keys';
import { Announcer, ResetButton, WorkspaceFooter } from './parts';

interface Last {
  key: string;
  code: string;
  number: number;
}

/** Lights each key as it is pressed. Nothing is recorded beyond which keys have answered. */
export function KeyboardTester({ name }: { name: string; sample: string; slug: string }) {
  const [down, setDown] = useState<ReadonlySet<string>>(new Set());
  const [seen, setSeen] = useState<ReadonlySet<string>>(new Set());
  const [last, setLast] = useState<Last>();

  function press(e: KeyboardEvent) {
    // Tab keeps working, so the keyboard can leave this area.
    if (e.key !== 'Tab') e.preventDefault();
    setDown((old) => new Set(old).add(e.code));
    setSeen((old) => new Set(old).add(e.code));
    setLast({ key: e.key === ' ' ? 'Space' : e.key, code: e.code, number: e.keyCode });
  }
  function release(e: KeyboardEvent) {
    e.preventDefault();
    // Print Screen only reports its release.
    setSeen((old) => new Set(old).add(e.code));
    setDown((old) => {
      const next = new Set(old);
      next.delete(e.code);
      return next;
    });
  }

  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status="success"
    >
      {/* eslint-disable-next-line jsx-a11y-x/no-noninteractive-element-interactions */}
      <div
        // The area itself is what gets tested, so it takes the keys.
        role="application"
        // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
        tabIndex={0}
        aria-label="Key test area. Click here, then press keys."
        className="flex flex-col gap-xs overflow-x-auto rounded-md border border-border bg-surface-secondary p-md focus:border-primary"
        onKeyDown={press}
        onKeyUp={release}
        onBlur={() => setDown(new Set())}
      >
        <p className="text-body-sm text-on-surface-secondary">
          Click here, then press keys. Tested keys stay marked.
        </p>
        {ROWS.map((row, index) => (
          <div key={index} className="flex flex-wrap gap-xs">
            {row.map((key) => (
              <span
                key={key.code}
                data-key={key.code}
                data-state={down.has(key.code) ? 'down' : seen.has(key.code) ? 'tested' : 'idle'}
                className={`min-w-9 rounded-base border px-sm py-xs text-center text-label-md ${
                  down.has(key.code)
                    ? 'border-primary bg-primary-container text-on-surface'
                    : seen.has(key.code)
                      ? 'border-primary bg-surface font-semibold text-on-surface underline'
                      : 'border-border-strong bg-surface text-on-surface-secondary'
                }`}
              >
                {key.label}
              </span>
            ))}
          </div>
        ))}
      </div>

      <dl className="grid grid-cols-2 gap-sm rounded-md border border-border bg-editor p-md sm:grid-cols-4">
        {[
          ['Last key', last?.key ?? '–'],
          ['Code', last?.code ?? '–'],
          ['Key number', last ? String(last.number) : '–'],
          ['Keys tested', String(seen.size)],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-label-md text-on-surface-secondary">{label}</dt>
            <dd className="font-mono text-body-sm break-all text-on-editor">{value}</dd>
          </div>
        ))}
      </dl>

      <div>
        <ResetButton
          onClick={() => {
            setDown(new Set());
            setSeen(new Set());
            setLast(undefined);
          }}
        />
      </div>
      <Announcer message={last ? `${last.key} pressed` : ''} />
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
