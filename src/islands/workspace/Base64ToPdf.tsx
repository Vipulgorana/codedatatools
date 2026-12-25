import { useMemo, useState } from 'react';
import { useGivenText } from './hooks';
import { engine, type Base64PdfData } from '../../engines/base64-pdf';
import { buttonClass } from '../../components/ui/variants';
import { Icon } from './Icon';
import { Announcer, Message, WorkspaceFooter } from './parts';

export function Base64ToPdf({ name }: { name: string; sample: string; slug: string }) {
  const [text, setText] = useState('');
  useGivenText(text, setText);
  const [note, setNote] = useState('');
  const result = useMemo(() => engine(text, undefined, { progress: () => undefined }), [text]);
  const data = result.ok ? (result.data as Base64PdfData) : undefined;
  const empty = text.trim() === '';

  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={data ? 'success' : empty ? 'empty' : 'invalid'}
    >
      <label className="flex flex-col gap-xs text-label-md text-on-surface-secondary">
        Base64 text
        <textarea
          value={text}
          rows={8}
          spellCheck={false}
          placeholder="JVBERi0xLjcK…"
          className="resize-y rounded-base border border-border-input bg-surface px-md py-xs font-mono text-body-sm text-on-surface"
          onChange={(e) => {
            setText(e.target.value);
            setNote('');
          }}
        />
      </label>
      {!data && !empty && (
        <Message tone="error" role="alert" title={result.diagnostics[0]?.message ?? ''} />
      )}
      {data && <Message tone="info" title={result.output ?? ''} />}
      <div className="flex flex-wrap gap-sm">
        <button
          type="button"
          className={buttonClass('primary', 'md')}
          disabled={!data}
          onClick={() => {
            if (!data) return;
            const url = URL.createObjectURL(new Blob([data.bytes], { type: 'application/pdf' }));
            const link = document.createElement('a');
            link.href = url;
            link.download = 'document.pdf';
            link.click();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
            setNote('Downloaded document.pdf.');
          }}
        >
          <Icon name="download" size={18} />
          Download PDF
        </button>
        <button type="button" className={buttonClass('ghost', 'md')} onClick={() => setText('')}>
          Clear
        </button>
      </div>
      <p className="text-label-sm text-primary">{note}</p>
      <Announcer message={note || (data ? (result.output ?? '') : '')} />
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
