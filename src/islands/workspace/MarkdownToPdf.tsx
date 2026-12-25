import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useGivenText } from './hooks';
import { engine, type MarkdownData } from '../../engines/markdown-render';
import { buttonClass } from '../../components/ui/variants';
import { Icon } from './Icon';
import { ChooseButton } from './ImageInput';
import { MarkdownPreview } from './MarkdownPreview';
import { Message, WorkspaceFooter } from './parts';

const SAMPLE =
  '# Meeting notes\n\n**Date:** 1 March\n\n- Ship the report\n- Book the room\n\n| Item | Owner |\n| --- | --- |\n| Report | Sam |\n';

export function MarkdownToPdf({ name }: { name: string; sample: string; slug: string }) {
  const [text, setText] = useState(SAMPLE);
  useGivenText(text, setText);
  const source = useDeferredValue(text);
  const result = useMemo(() => engine(source, {}, { progress: () => undefined }), [source]);
  const data = result.ok ? (result.data as MarkdownData) : undefined;

  // The print rules in global.css apply only while this tool is open.
  useEffect(() => {
    document.body.classList.add('cdt-printable');
    return () => document.body.classList.remove('cdt-printable');
  }, []);

  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={data && text.trim() ? 'success' : 'empty'}
    >
      <label className="flex flex-col gap-xs text-label-md text-on-surface-secondary">
        Markdown
        <textarea
          value={text}
          rows={10}
          spellCheck={false}
          className="resize-y rounded-base border border-border-input bg-surface px-md py-xs font-mono text-body-sm text-on-surface"
          onChange={(e) => setText(e.target.value)}
        />
      </label>
      <div className="flex flex-wrap gap-sm">
        <button
          type="button"
          className={buttonClass('primary', 'md')}
          disabled={!data || !text.trim()}
          onClick={() => window.print()}
        >
          <Icon name="print" size={18} />
          Save as PDF
        </button>
        <ChooseButton
          label="Open .md file"
          multiple={false}
          accept=".md,.markdown,.txt,text/markdown,text/plain"
          onFiles={(files) => void files[0]?.text().then(setText)}
        />
      </div>
      <p className="text-body-sm text-on-surface-secondary">
        In the print window, choose “Save as PDF” as the printer.
      </p>
      {!result.ok && (
        <Message tone="error" role="alert" title={result.diagnostics[0]?.message ?? ''} />
      )}
      {data && (
        <div
          data-print-area
          role="region"
          aria-label="Page preview"
          className="rounded-md border border-border bg-surface p-lg"
        >
          <MarkdownPreview data={data} />
        </div>
      )}
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
