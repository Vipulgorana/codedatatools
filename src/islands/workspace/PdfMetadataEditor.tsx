/** Shows what a PDF says about itself, and writes other details or none (ADR-079). */
import { useEffect, useId, useRef, useState } from 'react';
import { formatFileSize } from '../../engines/image-output';
import {
  AUTOMATIC,
  EDITABLE,
  type AutomaticDetail,
  type EditableDetail,
  type PdfDetails,
} from '../../engines/pdf-metadata';
import { baseName, MAX_PDF_BYTES, plural } from '../../engines/pdf-shared';
import { useProvidedFiles } from './hooks';
import { saveBlob } from './imageCanvas';
import { type Deliver, isDownload, OpenFilesIn } from './OpenFilesIn';
import { ChooseButton, DropArea } from './ImageInput';
import { Announcer, Message, StatusRegion, ToolbarButton, WorkspaceFooter } from './parts';
import { PDF_ACCEPT, pdfBlob, pdfMessage, runPdf, samplePdf, SIGNATURE_NOTE } from './pdfFiles';
import {
  openSource,
  PasswordForm,
  PdfHint,
  readSource,
  sourceFile,
  useClosing,
  type PdfSource,
} from './PdfParts';

type Values = Record<EditableDetail, string>;
const EMPTY: Values = { title: '', author: '', subject: '', keywords: '' };
const EDITABLE_LIST = Object.entries(EDITABLE) as [EditableDetail, string][];

export function PdfMetadataEditor({ name }: { name: string }) {
  const [source, setSource] = useState<PdfSource | null>(null);
  const [details, setDetails] = useState<PdfDetails | null>(null);
  const [values, setValues] = useState<Values>(EMPTY);
  const [removeRest, setRemoveRest] = useState(true);
  const [problem, setProblem] = useState('');
  const [said, setSaid] = useState('');
  const [busy, setBusy] = useState(false);
  const choose = useRef<HTMLButtonElement>(null);
  const run = useRef<AbortController | null>(null);
  const id = useId();
  useClosing(source ? [source] : []);
  useProvidedFiles(() => (source ? [sourceFile(source)] : []));
  useEffect(() => () => run.current?.abort(), []);

  async function show(next: PdfSource) {
    setSource(next);
    setDetails(null);
    if (!next.view) return;
    try {
      const { bytes, password } = next;
      const result = await runPdf(
        { task: 'details', file: { bytes, password } },
        new AbortController().signal,
      );
      const found = result.details ?? { fields: {}, others: {}, xmp: '' };
      setDetails(found);
      const { title = '', author = '', subject = '', keywords = '' } = found.fields;
      setValues({ title, author, subject, keywords });
    } catch (error) {
      setProblem(pdfMessage(error));
    }
  }
  async function add(files: readonly File[]) {
    const [file] = files;
    if (!file || busy) return;
    setProblem(files.length > 1 ? 'One PDF at a time. Only the first file was opened.' : '');
    setSaid('');
    await show(await readSource(file, MAX_PDF_BYTES));
  }
  function clear() {
    setSource(null);
    setDetails(null);
    setValues(EMPTY);
    setProblem('');
    setSaid('');
    choose.current?.focus();
  }
  async function save(deliver: Deliver = saveBlob) {
    if (!source || !details || busy) return;
    const stop = new AbortController();
    run.current = stop;
    setBusy(true);
    setProblem('');
    setSaid('');
    try {
      const { bytes, password } = source;
      const { files, info } = await runPdf(
        { task: 'metadata', file: { bytes, password }, options: { values, removeRest } },
        stop.signal,
      );
      const blob = pdfBlob(files[0] as Uint8Array<ArrayBuffer>);
      const file = `${baseName(source.name)}-details.pdf`;
      deliver(blob, file);
      if (!isDownload(deliver)) return;
      setSaid(
        `Downloaded ${file}, ${formatFileSize(blob.size)}.${info.isSigned ? ` ${SIGNATURE_NOTE}` : ''}`,
      );
    } catch (error) {
      if (!stop.signal.aborted) setProblem(pdfMessage(error));
    } finally {
      setBusy(false);
    }
  }

  const automatic: [string, string][] = details
    ? [
        ...(Object.entries(AUTOMATIC) as [AutomaticDetail, string][]).flatMap(
          ([key, label]): [string, string][] => {
            const value = details.fields[key];
            return value ? [[label, value]] : [];
          },
        ),
        ...Object.entries(details.others),
        ...(details.xmp
          ? [
              [
                'XMP',
                `A second set of details, ${plural(details.xmp.length, 'character')}. It is always removed, because it would contradict your changes.`,
              ] as [string, string],
            ]
          : []),
      ]
    : [];
  const isOn = details !== null;
  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={busy ? 'running' : isOn ? 'success' : source || problem ? 'invalid' : 'empty'}
    >
      <div className="cdt-card">
        <div
          role="group"
          aria-label="PDF actions"
          className="flex flex-wrap items-center gap-sm bg-surface-secondary p-sm"
        >
          <ChooseButton
            label="Choose PDF"
            accept={PDF_ACCEPT}
            multiple={false}
            onFiles={(files) => void add(files)}
            buttonRef={choose}
          />
          <ToolbarButton
            variant="secondary"
            iconOnPhone
            icon="download"
            disabled={!isOn || busy}
            reason={busy ? 'the PDF is being made' : 'no file yet'}
            onClick={() => void save()}
          >
            Download PDF
          </ToolbarButton>
          {isOn && (
            <OpenFilesIn
              toolName={name}
              make={(deliver) => void save(deliver)}
              disabled={busy}
              reason={'the PDF is being made'}
            />
          )}
          {source === null ? (
            <ToolbarButton
              iconOnPhone
              icon="description"
              onClick={() => {
                choose.current?.focus();
                void samplePdf().then((file) => add([file]));
              }}
            >
              Sample
            </ToolbarButton>
          ) : (
            <ToolbarButton iconOnPhone icon="delete" disabled={busy} onClick={clear}>
              Clear
            </ToolbarButton>
          )}
        </div>
        <div className="cdt-stack">
          {problem && <Message tone="error" role="alert" title={problem} />}
          {source && !source.view && (
            <Message
              tone={source.problem ? 'error' : 'info'}
              role="alert"
              title={source.problem ? `${source.name}: ${source.problem}` : source.name}
            >
              {source.isLocked && (
                <div className="flex flex-col gap-xs">
                  {!source.problem && <p>This PDF is locked. Type its password to open it.</p>}
                  <PasswordForm
                    source={source}
                    onSubmit={async (password) => show(await openSource(source, password))}
                  />
                </div>
              )}
            </Message>
          )}
          <Announcer message={said} />
          <StatusRegion>{busy && <Message tone="info" title="Making the PDF…" />}</StatusRegion>
          {!busy && said && <Message tone="success" title={said} />}
          <DropArea onFiles={(files) => void add(files)}>
            {!source?.view ? (
              <PdfHint several={false} />
            ) : (
              details && (
                <div className="flex flex-col gap-md p-md" data-pdf-details>
                  <p className="text-label-lg wrap-anywhere text-on-surface">{source.name}</p>
                  <div className="grid gap-md md:grid-cols-2">
                    {EDITABLE_LIST.map(([key, label]) => (
                      <div key={key} className="flex flex-col gap-xs">
                        <label
                          htmlFor={`${id}-${key}`}
                          className="text-label-md text-on-surface-secondary"
                        >
                          {label}
                        </label>
                        <input
                          id={`${id}-${key}`}
                          type="text"
                          autoComplete="off"
                          className="cdt-field w-full"
                          value={values[key]}
                          onChange={(e) => {
                            setSaid('');
                            setValues({ ...values, [key]: e.target.value });
                          }}
                        />
                      </div>
                    ))}
                  </div>
                  {automatic.length > 0 && (
                    <>
                      <label className="flex items-center gap-sm text-body-md text-on-surface">
                        <input
                          type="checkbox"
                          className="size-4 accent-primary"
                          checked={removeRest}
                          onChange={(e) => {
                            setSaid('');
                            setRemoveRest(e.target.checked);
                          }}
                        />
                        Remove what programs added
                      </label>
                      <dl className="grid gap-x-md gap-y-xs text-body-sm sm:grid-cols-[max-content_minmax(0,1fr)]">
                        {automatic.map(([label, value]) => (
                          <div key={label} className="contents">
                            <dt className="text-on-surface-secondary">{label}</dt>
                            <dd
                              className={`wrap-anywhere text-on-surface ${removeRest && label !== 'XMP' ? 'line-through' : ''}`}
                            >
                              {value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </>
                  )}
                  {automatic.length === 0 &&
                    EDITABLE_LIST.every(([key]) => !details.fields[key]) && (
                      <p className="text-body-sm text-on-surface-secondary">
                        This PDF carries no details about itself. You can add some above.
                      </p>
                    )}
                </div>
              )
            )}
          </DropArea>
        </div>
      </div>
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
