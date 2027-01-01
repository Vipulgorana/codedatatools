import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useGivenText } from './hooks';
import { engine, type MarkdownData } from '../../engines/markdown-render';
import { buttonClass } from '../../components/ui/variants';
import { DocCard, paneTextClass } from './DocCard';
import { Icon } from './Icon';
import { ChooseButton } from './ImageInput';
import { MarkdownPreview } from './MarkdownPreview';
import { BarSelect } from './OptionsBar';
import { Message, WorkspaceFooter } from './parts';

const SAMPLE =
  '# Meeting notes\n\n**Date:** 1 March\n\n- Ship the report\n- Book the room\n\n| Item | Owner |\n| --- | --- |\n| Report | Sam |\n';

export function MarkdownToPdf({ name }: { name: string; sample: string; slug: string }) {
  const [text, setText] = useState(SAMPLE);
  useGivenText(text, setText);
  const source = useDeferredValue(text);
  const result = useMemo(() => engine(source, {}, { progress: () => undefined }), [source]);
  const data = result.ok ? (result.data as MarkdownData) : undefined;

  const [paper, setPaper] = useState<'A4' | 'letter'>('A4');
  // The page size of the printout. A constructed sheet is allowed by the Content Security Policy.
  useEffect(() => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(`@page { size: ${paper} }`);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    return () => {
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== sheet);
    };
  }, [paper]);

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
      <DocCard
        actions={
          <>
            <button
              type="button"
              className={buttonClass('primary', 'sm')}
              disabled={!data || !text.trim()}
              onClick={() => window.print()}
            >
              <Icon name="print" size={16} />
              Save as PDF
            </button>
            <ChooseButton
              label="Open .md file"
              isAgain
              multiple={false}
              accept=".md,.markdown,.txt,text/markdown,text/plain"
              onFiles={(files) => void files[0]?.text().then(setText)}
            />
            <button
              type="button"
              className={buttonClass('neutral', 'sm')}
              onClick={() => setText(SAMPLE)}
            >
              <Icon name="description" size={16} />
              Try a sample
            </button>
            <button
              type="button"
              className={buttonClass('danger', 'sm')}
              onClick={() => setText('')}
            >
              Clear
            </button>
            <span className="flex-1" />
            <BarSelect
              label="Paper"
              value={paper}
              onChange={(value) => setPaper(value as typeof paper)}
            >
              <option value="A4">A4</option>
              <option value="letter">US Letter</option>
            </BarSelect>
          </>
        }
        leftTitle="Markdown"
        left={
          <textarea
            aria-label="Markdown"
            value={text}
            rows={10}
            spellCheck={false}
            className={paneTextClass}
            onChange={(e) => setText(e.target.value)}
          />
        }
        rightTitle="What the PDF looks like"
        right={
          <>
            {!result.ok && (
              <Message tone="error" role="alert" title={result.diagnostics[0]?.message ?? ''} />
            )}
            {data && (
              <div
                data-print-area
                role="region"
                aria-label="Page preview"
                // Focusable so the keyboard can scroll it (WCAG 2.1.1).
                // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
                tabIndex={0}
                className="min-h-0 flex-1 overflow-auto rounded-base border border-border bg-surface p-lg"
              >
                <MarkdownPreview data={data} />
              </div>
            )}
          </>
        }
        status="In the print window, choose “Save as PDF” as the printer."
      />
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
