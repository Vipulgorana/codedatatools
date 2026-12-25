import { useState } from 'react';
import { useGivenText } from './hooks';
import { readId } from '../../engines/uuid-decode';
import { PartsTable } from './PartsTable';
import { Message, WorkspaceFooter } from './parts';

const SAMPLE = '017f22e2-79b0-7cc3-98c4-dc0c0c07398f';

export function UuidDecoder({ name }: { name: string; sample: string; slug: string }) {
  const [text, setText] = useState(SAMPLE);
  useGivenText(text, setText);
  const reading = readId(text);
  const isWrong = text.trim() !== '' && !reading;
  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={reading ? 'success' : isWrong ? 'invalid' : 'empty'}
    >
      <label className="flex flex-col gap-xs text-label-md text-on-surface-secondary">
        UUID or ULID
        <input
          type="text"
          autoComplete="off"
          spellCheck={false}
          className="min-h-control-md w-full max-w-[36rem] rounded-base border border-border-input bg-surface px-md py-xs font-mono text-mono-md text-on-surface"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </label>
      {isWrong && (
        <Message
          tone="error"
          role="alert"
          title="This is neither a UUID (32 hexadecimal digits) nor a ULID (26 characters)."
        />
      )}
      {reading && (
        <div className="cdt-card">
          <PartsTable groups={[{ rows: reading.rows }]} />
        </div>
      )}
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
