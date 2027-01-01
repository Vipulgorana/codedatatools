import { useRef, useState } from 'react';
import { buttonClass } from '../../components/ui/variants';
import { describeChange, formatFileSize } from '../../engines/image-output';
import { MAX_ZIP_FILES, MAX_ZIP_INPUT, packZip, tooLarge, zipName } from '../../engines/zip-make';
import { saveBlob } from '../../workspace/deliver';
import { useProvidedFiles } from './hooks';
import { Icon } from './Icon';
import { ChooseButton, DropArea, FileHint, NoUpload } from './ImageInput';
import { asFile } from './OpenFilesIn';
import { Announcer, Message, ToolbarButton, WorkspaceFooter } from './parts';

interface Entry {
  id: number;
  file: File;
}

export function ZipMaker({ name }: { name: string }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [typed, setTyped] = useState('');
  const [notice, setNotice] = useState('');
  const [said, setSaid] = useState('');
  const [busy, setBusy] = useState(false);
  const nextId = useRef(1);
  const choose = useRef<HTMLButtonElement>(null);
  const total = entries.reduce((sum, e) => sum + e.file.size, 0);
  const problem = total > MAX_ZIP_INPUT ? tooLarge() : '';
  const status =
    entries.length === 0 ? 'empty' : busy ? 'running' : problem ? 'invalid' : 'success';

  useProvidedFiles(() => entries.map((e) => asFile(e.file, e.file.name)));

  function add(files: readonly File[]) {
    setSaid('');
    const room = MAX_ZIP_FILES - entries.length;
    setNotice(
      files.length > room
        ? `Up to ${MAX_ZIP_FILES} files fit in one ZIP here. The others were left out.`
        : '',
    );
    const added = files.slice(0, room).map((file) => ({ id: nextId.current++, file }));
    setEntries((list) => [...list, ...added]);
  }
  function remove(id: number) {
    setSaid('');
    setEntries((list) => list.filter((e) => e.id !== id));
    choose.current?.focus();
  }
  function clear() {
    setEntries([]);
    setNotice('');
    setSaid('');
    choose.current?.focus();
  }
  async function download() {
    setBusy(true);
    setSaid('');
    try {
      const zip = await packZip(
        entries.map((e) => ({ name: e.file.name || 'file', file: e.file })),
        new Date(),
      );
      const file = zipName(typed);
      saveBlob(zip, file);
      setSaid(`${file} saved: ${formatFileSize(zip.size)} (${describeChange(total, zip.size)}).`);
    } catch {
      setNotice('The ZIP file could not be made. A file may have been moved or deleted.');
    }
    setBusy(false);
  }
  const sample = () =>
    add([
      new File(['name,city\nAsha,Pune\nBen,Lyon\n'.repeat(50)], 'people.csv', {
        type: 'text/csv',
      }),
      new File(['Remember to send the report on Friday.\n'], 'notes.txt', { type: 'text/plain' }),
    ]);

  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={status}
    >
      <div className="cdt-card" data-empty={entries.length === 0 || undefined}>
        <div
          role="group"
          aria-label="File actions"
          className="flex flex-wrap items-center gap-sm bg-surface-secondary p-sm"
        >
          <ChooseButton label="Choose files" multiple accept="" onFiles={add} buttonRef={choose} />
          <ToolbarButton
            variant="secondary"
            icon="download"
            disabled={status !== 'success'}
            reason={problem ? 'the files are too large' : 'there is no file yet'}
            onClick={() => void download()}
          >
            Download ZIP
          </ToolbarButton>
          <ToolbarButton
            variant="neutral"
            iconOnPhone={entries.length > 0}
            icon="description"
            onClick={sample}
          >
            {entries.length === 0 ? 'Try a sample' : 'Sample'}
          </ToolbarButton>
          <ToolbarButton
            variant="danger"
            iconOnPhone
            icon="delete"
            disabled={entries.length === 0}
            reason="the list is empty"
            onClick={clear}
          >
            Clear
          </ToolbarButton>
        </div>
        <div className="cdt-stack">
          {notice && <Message tone="warning" role="alert" title={notice} />}
          {problem && <Message tone="error" role="alert" title={problem} />}
          <Announcer message={busy ? 'Making the ZIP file' : ''} />
          <DropArea onFiles={add}>
            {entries.length === 0 ? (
              <FileHint icon="compress" title="Drop files here" text="Any kind of file works." />
            ) : (
              <div className="flex flex-col gap-sm p-md">
                <label className="flex flex-col gap-xs text-label-lg text-on-surface sm:max-w-80">
                  Name of the ZIP file
                  <input
                    type="text"
                    className="min-h-11 rounded-sm border border-border-input bg-surface px-sm text-body-md text-on-surface"
                    placeholder="files"
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                  />
                </label>
                <ul
                  aria-label="Files"
                  // Focusable so the keyboard can scroll it (WCAG 2.1.1).
                  // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
                  tabIndex={0}
                  className="flex max-h-96 flex-col divide-y divide-border overflow-y-auto"
                >
                  {entries.map(({ id, file }) => (
                    <li key={id} className="flex items-center gap-md py-xs">
                      <span className="min-w-0 flex-1 text-body-md wrap-anywhere text-on-surface">
                        {file.name}
                      </span>
                      <span className="text-body-sm text-on-surface-secondary">
                        {formatFileSize(file.size)}
                      </span>
                      <button
                        type="button"
                        className={buttonClass('ghost', 'sm')}
                        aria-label={`Remove ${file.name}`}
                        onClick={() => remove(id)}
                      >
                        <Icon name="close" size={16} />
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="text-body-sm text-on-surface-secondary">
                  {entries.length === 1 ? 'One file' : `${entries.length} files`},{' '}
                  {formatFileSize(total)} before compression.
                </p>
                <p role="status" className="text-body-sm text-on-surface">
                  {said}
                </p>
              </div>
            )}
          </DropArea>
        </div>
        {entries.length === 0 && <NoUpload />}
      </div>
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
