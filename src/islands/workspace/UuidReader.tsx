import { useState } from 'react';
import { readUuid } from '../../engines/uuid-generate/read';
import { PartsTable } from './PartsTable';

/** Below the generator: paste a UUID and see what it says. */
export function UuidReader() {
  const [text, setText] = useState('');
  const reading = readUuid(text);
  const isWrong = text.trim() !== '' && !reading;
  return (
    <section aria-labelledby="uuid-reader" className="cdt-card" data-uuid-reader>
      <div className="flex flex-col gap-xs p-md">
        <h2 id="uuid-reader" className="text-title-md text-on-surface">
          Read a UUID
        </h2>
        <label htmlFor="uuid-reader-input" className="text-label-md text-on-surface-secondary">
          UUID to read
        </label>
        <input
          id="uuid-reader-input"
          type="text"
          autoComplete="off"
          spellCheck={false}
          placeholder="017f22e2-79b0-7cc3-98c4-dc0c0c07398f"
          aria-invalid={isWrong}
          aria-describedby="uuid-reader-note"
          className="min-h-control-md w-full max-w-[36rem] rounded-base border border-border-input bg-surface px-md py-xs font-mono text-mono-md text-on-surface"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <p id="uuid-reader-note" role="status" className="text-body-sm text-on-surface-secondary">
          {isWrong
            ? 'This is not a UUID. It needs 32 hexadecimal digits, with or without the four hyphens.'
            : reading
              ? `Version ${reading.version}`.replace(/^Version (Nil|Max|Not)/, '$1')
              : 'Shows the version and, for versions 1, 6 and 7, the time it was created.'}
        </p>
      </div>
      {reading && (
        <PartsTable
          groups={[
            {
              rows: [
                { label: 'Version', value: reading.version },
                { label: 'Variant', value: reading.variant },
                ...(reading.created ? [{ label: 'Created (UTC)', value: reading.created }] : []),
                ...reading.details,
                { label: 'Standard form', value: reading.uuid },
              ],
            },
          ]}
        />
      )}
    </section>
  );
}
