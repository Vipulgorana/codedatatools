import { useEffect, useState } from 'react';
import { saveBlob } from '../../workspace/deliver';
import { useGivenText } from './hooks';
import { engine, type TextPdfOptions } from '../../engines/text-pdf';
import { buttonClass } from '../../components/ui/variants';
import { DocCard, paneTextClass, PdfPagePreview } from './DocCard';
import { Icon } from './Icon';
import { ChooseButton } from './ImageInput';
import { Select } from './OptionsBar';
import { Announcer, Message, WorkspaceFooter } from './parts';

const SAMPLE = `Meeting notes, 3 March

Present: Ana, Ben, Chloe

1. The new price list is ready. Ben sends it to the shops on Friday.
2. The stand at the spring fair is booked for two days.
3. Chloe asks the printer for 500 flyers.

Next meeting: 17 March, 10:00`;

export function TextToPdf({ name }: { name: string; sample: string; slug: string }) {
  const [text, setText] = useState('');
  useGivenText(text, setText);
  const [options, setOptions] = useState<Required<TextPdfOptions>>({
    page: 'a4',
    font: 'sans',
    size: 11,
  });
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState('');
  const result = engine(text, options, { progress: () => undefined });
  const empty = text.trim() === '';

  // The preview is the real file, made a moment after typing stops.
  const [preview, setPreview] = useState<{ bytes: Uint8Array<ArrayBuffer>; pages: number }>();
  const { page, font, size } = options;
  const ready = result.ok;
  useEffect(() => {
    if (!ready) return;
    let current = true;
    const timer = window.setTimeout(() => {
      void import('../../engines/text-pdf/write')
        .then(({ writeTextPdf }) => writeTextPdf(text, { page, font, size }))
        .then(({ bytes, pages }) => {
          if (current) setPreview({ bytes: new Uint8Array(bytes), pages });
        })
        .catch(() => current && setPreview(undefined));
    }, 500);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [ready, text, page, font, size]);

  async function download() {
    setBusy(true);
    setFailed('');
    try {
      // The PDF library is large, so it loads only when a file is made.
      const { writeTextPdf } = await import('../../engines/text-pdf/write');
      const { bytes, pages } = await writeTextPdf(text, options);
      saveBlob(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), 'text.pdf');
      setNote(`Downloaded text.pdf, ${pages} page${pages === 1 ? '' : 's'}.`);
    } catch {
      setFailed('The PDF could not be made.');
    } finally {
      setBusy(false);
    }
  }

  const select = <K extends keyof Required<TextPdfOptions>>(
    key: K,
    label: string,
    choices: [Required<TextPdfOptions>[K], string][],
  ) => (
    <label className="flex items-center gap-xs text-label-md text-on-surface-secondary">
      {label}
      <Select
        className="min-h-control-md"
        value={String(options[key])}
        onChange={(e) => {
          const chosen = choices.find(([value]) => String(value) === e.target.value);
          if (chosen) setOptions({ ...options, [key]: chosen[0] });
        }}
      >
        {choices.map(([value, title]) => (
          <option key={String(value)} value={String(value)}>
            {title}
          </option>
        ))}
      </Select>
    </label>
  );

  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={result.ok ? 'success' : empty ? 'empty' : 'invalid'}
    >
      <DocCard
        actions={
          <>
            <button
              type="button"
              className={buttonClass('primary', 'sm')}
              disabled={!result.ok || busy}
              onClick={() => void download()}
            >
              <Icon name="download" size={16} />
              Download PDF
            </button>
            <ChooseButton
              label="Open text file"
              isAgain
              multiple={false}
              accept=".txt,.md,.log,.csv,text/plain"
              onFiles={(files) =>
                void files[0]?.text().then((t) => {
                  setText(t.slice(0, 500_001));
                  setNote('');
                })
              }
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
              onClick={() => {
                setText('');
                setNote('');
              }}
            >
              Clear
            </button>
            <span className="flex-1" />
            {select('page', 'Paper', [
              ['a4', 'A4'],
              ['letter', 'US Letter'],
            ])}
            {select('font', 'Font', [
              ['sans', 'Helvetica'],
              ['serif', 'Times'],
              ['mono', 'Courier'],
            ])}
            {select('size', 'Size', [
              [9, '9 pt'],
              [11, '11 pt'],
              [13, '13 pt'],
              [16, '16 pt'],
            ])}
          </>
        }
        leftTitle="Your text"
        left={
          <textarea
            aria-label="Your text"
            value={text}
            rows={12}
            className={paneTextClass.replace('font-mono ', '')}
            onChange={(e) => {
              setText(e.target.value);
              setNote('');
            }}
          />
        }
        rightTitle="What the PDF looks like"
        rightNote={
          result.ok && preview ? (
            <span>
              {preview.pages} page{preview.pages === 1 ? '' : 's'}
            </span>
          ) : undefined
        }
        right={
          <>
            {!result.ok && !empty && (
              <Message tone="error" role="alert" title={result.diagnostics[0]?.message ?? ''} />
            )}
            {failed && <Message tone="error" role="alert" title={failed} />}
            {result.ok && preview ? (
              <PdfPagePreview bytes={preview.bytes} />
            ) : (
              empty && (
                <p className="text-body-sm text-on-surface-secondary">
                  Your first page shows here.
                </p>
              )
            )}
          </>
        }
      />
      <p className="text-label-sm text-primary">{note}</p>
      <Announcer message={note} />
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
