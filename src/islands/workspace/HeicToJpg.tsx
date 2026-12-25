import { useState } from 'react';
import { isHeicBytes, MAX_HEIC_BYTES, outputName } from '../../engines/heic';
import { buildZip } from '../../engines/zip-store';
import { uniqueNames } from '../../engines/image-output';
import { buttonClass } from '../../components/ui/variants';
import { Icon } from './Icon';
import { ChooseButton, DropArea } from './ImageInput';
import { saveBlob } from './imageCanvas';
import { OpenFilesIn } from './OpenFilesIn';
import { BarSelect } from './OptionsBar';
import { Announcer, WorkspaceFooter } from './parts';

const TYPES = { jpg: 'image/jpeg', png: 'image/png' } as const;

interface Row {
  id: number;
  name: string;
  file?: Blob;
  problem?: string;
}

export function HeicToJpg({ name }: { name: string; sample: string; slug: string }) {
  const [format, setFormat] = useState<keyof typeof TYPES>('jpg');
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState('');
  const [note, setNote] = useState('');

  async function open(files: File[]) {
    if (busy) return;
    setRows([]);
    setNote('');
    const made: Row[] = [];
    const chosen = files.slice(0, 30);
    try {
      for (const [i, file] of chosen.entries()) {
        setBusy(`Converting ${i + 1} of ${chosen.length}…`);
        const row: Row = { id: i, name: file.name || 'photo.heic' };
        const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
        if (file.size > MAX_HEIC_BYTES) row.problem = 'Larger than 50 MB.';
        else if (!isHeicBytes(head)) row.problem = 'This is not a HEIC or HEIF photo.';
        else
          try {
            // The decoder is large, so it loads only when a photo is chosen. LGPL-3.0.
            const { heicTo } = await import('heic-to/csp');
            row.file = await heicTo({ blob: file, type: TYPES[format], quality: 0.92 });
            row.name = outputName(row.name, format);
          } catch {
            row.problem = 'The photo could not be read. The file may be damaged.';
          }
        made.push(row);
        setRows([...made]);
      }
      const count = made.filter((r) => r.file).length;
      setNote(`${count} of ${chosen.length} converted.`);
    } finally {
      setBusy('');
    }
  }

  const done = rows.filter((r): r is Row & { file: Blob } => !!r.file);
  async function downloadAll() {
    const names = uniqueNames(done.map((r) => r.name));
    const entries = await Promise.all(
      done.map(async (r, i) => ({
        name: names[i] ?? r.name,
        bytes: new Uint8Array(await r.file.arrayBuffer()),
      })),
    );
    saveBlob(
      new Blob(buildZip(entries, new Date()) as Uint8Array<ArrayBuffer>[], {
        type: 'application/zip',
      }),
      'photos.zip',
    );
  }

  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={busy ? 'running' : done.length ? 'success' : rows.length ? 'invalid' : 'empty'}
    >
      <DropArea compact onFiles={(files) => void open(files)}>
        <div className="flex flex-col gap-sm rounded-md border border-border bg-surface-secondary p-md">
          <div className="flex flex-wrap items-center gap-md">
            <ChooseButton
              label="Choose HEIC photos"
              multiple
              accept=".heic,.heif,image/heic,image/heif"
              onFiles={(files) => void open(files)}
            />
            <BarSelect
              label="Save as"
              value={format}
              onChange={(value) => setFormat(value === 'png' ? 'png' : 'jpg')}
            >
              <option value="jpg">JPG</option>
              <option value="png">PNG</option>
            </BarSelect>
          </div>
          <p className="text-body-sm text-on-surface-secondary">
            Or drop the photos here. Choose the format first. Up to 30 photos at a time.
          </p>
        </div>
      </DropArea>
      {busy && <p className="text-body-sm text-on-surface">{busy}</p>}
      {rows.length > 0 && (
        <ul className="divide-y divide-border rounded-md border border-border bg-editor">
          {rows.map((row) => (
            <li
              key={row.id}
              className="flex flex-wrap items-center justify-between gap-sm px-md py-sm"
              data-heic-row
            >
              <span className="text-body-sm break-all text-on-editor">
                {row.name}
                {row.problem && <span className="block text-error-fg">{row.problem}</span>}
              </span>
              {row.file && (
                <button
                  type="button"
                  className={buttonClass('secondary', 'sm')}
                  aria-label={`Download ${row.name}`}
                  onClick={() => row.file && saveBlob(row.file, row.name)}
                >
                  <Icon name="download" size={16} />
                  Download
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {done.length > 0 && !busy && (
        <div className="flex flex-wrap items-center gap-sm">
          {done.length > 1 && (
            <button
              type="button"
              className={buttonClass('primary', 'md')}
              onClick={() => void downloadAll()}
            >
              <Icon name="download" size={18} />
              Download all as ZIP
            </button>
          )}
          <OpenFilesIn toolName={name} files={done.map((r) => ({ blob: r.file, name: r.name }))} />
        </div>
      )}
      <Announcer message={busy ? '' : note} />
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
