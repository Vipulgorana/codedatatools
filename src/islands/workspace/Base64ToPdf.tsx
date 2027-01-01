import { useMemo, useState } from 'react';
import { saveBlob } from '../../workspace/deliver';
import { useGivenText } from './hooks';
import { engine, type Base64PdfData } from '../../engines/base64-pdf';
import { buttonClass } from '../../components/ui/variants';
import { DocCard, paneTextClass, PdfPagePreview } from './DocCard';
import { Icon } from './Icon';
import { Announcer, Message, WorkspaceFooter } from './parts';

/** The sample PDF of the other tools, as Base64. */
async function sampleText(): Promise<string> {
  const { samplePdf } = await import('./pdfFiles');
  const bytes = new Uint8Array(await (await samplePdf()).arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192)
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}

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
      <DocCard
        actions={
          <>
            <button
              type="button"
              className={buttonClass('primary', 'sm')}
              disabled={!data}
              onClick={() => {
                if (!data) return;
                saveBlob(new Blob([data.bytes], { type: 'application/pdf' }), 'document.pdf');
                setNote('Downloaded document.pdf.');
              }}
            >
              <Icon name="download" size={16} />
              Download PDF
            </button>
            <button
              type="button"
              className={buttonClass('neutral', 'sm')}
              onClick={() => void sampleText().then(setText)}
            >
              <Icon name="description" size={16} />
              Try a sample
            </button>
            <button
              type="button"
              className={buttonClass('danger', 'sm')}
              onClick={() => {
                setText('');
                setNote('');
              }}
            >
              Clear
            </button>
          </>
        }
        leftTitle="Base64 text"
        left={
          <textarea
            aria-label="Base64 text"
            value={text}
            rows={8}
            spellCheck={false}
            placeholder="JVBERi0xLjcK…"
            className={`${paneTextClass} break-all`}
            onChange={(e) => {
              setText(e.target.value);
              setNote('');
            }}
          />
        }
        rightTitle="The file, before you download it"
        right={
          <>
            {!data && !empty && (
              <Message tone="error" role="alert" title={result.diagnostics[0]?.message ?? ''} />
            )}
            {data ? (
              <PdfPagePreview bytes={data.bytes} />
            ) : (
              empty && (
                <p className="text-body-sm text-on-surface-secondary">The first page shows here.</p>
              )
            )}
          </>
        }
        status={data ? result.output : undefined}
      />
      <p className="text-label-sm text-primary">{note}</p>
      <Announcer message={note || (data ? (result.output ?? '') : '')} />
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
