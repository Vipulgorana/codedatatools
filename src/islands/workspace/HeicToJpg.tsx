import { useState } from 'react';
import { isHeicBytes, MAX_HEIC_BYTES, outputName } from '../../engines/heic';
import { buildZip } from '../../engines/zip-store';
import { formatFileSize, uniqueNames } from '../../engines/image-output';
import { buttonClass } from '../../components/ui/variants';
import { saveBlob } from '../../workspace/deliver';
import { Icon } from './Icon';
import { openSample } from './sampleFiles';
import { FileStudio } from './FileStudio';
import { BlobPreview } from './ImagePreview';
import { OpenFilesIn } from './OpenFilesIn';
import type { OptionField } from './OptionsBar';
import { Announcer, ToolbarButton } from './parts';

const TYPES = { jpg: 'image/jpeg', png: 'image/png' } as const;

const OPTIONS: readonly OptionField[] = [
  {
    type: 'select',
    id: 'format',
    label: 'Save as',
    buttons: true,
    default: 'jpg',
    choices: [
      { value: 'jpg', label: 'JPG', hint: 'Small. Opens everywhere.' },
      { value: 'png', label: 'PNG', hint: 'Keeps every pixel. Much larger.' },
    ],
  },
];

interface Row {
  id: number;
  name: string;
  file?: Blob;
  problem?: string;
}

export function HeicToJpg({ name }: { name: string; sample: string; slug: string }) {
  const [format, setFormat] = useState<keyof typeof TYPES>('jpg');
  const [rows, setRows] = useState<Row[]>([]);
  const [chosen, setChosen] = useState<readonly File[]>([]);
  const [busy, setBusy] = useState('');
  const [note, setNote] = useState('');

  async function open(files: readonly File[], as = format) {
    if (busy) return;
    setRows([]);
    setNote('');
    const made: Row[] = [];
    const photos = files.slice(0, 30);
    setChosen(photos);
    try {
      for (const [i, file] of photos.entries()) {
        setBusy(`Converting ${i + 1} of ${photos.length}…`);
        const row: Row = { id: i, name: file.name || 'photo.heic' };
        const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
        if (file.size > MAX_HEIC_BYTES) row.problem = 'Larger than 50 MB.';
        else if (!isHeicBytes(head)) row.problem = 'This is not a HEIC or HEIF photo.';
        else
          try {
            // The decoder is large, so it loads only when a photo is chosen. LGPL-3.0.
            const { heicTo } = await import('heic-to/csp');
            row.file = await heicTo({ blob: file, type: TYPES[as], quality: 0.92 });
            row.name = outputName(row.name, as);
          } catch {
            row.problem = 'The photo could not be read. The file may be damaged.';
          }
        made.push(row);
        setRows([...made]);
      }
      const count = made.filter((r) => r.file).length;
      setNote(`${count} of ${photos.length} converted.`);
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

  const isReady = done.length > 0 && !busy;
  return (
    <FileStudio
      onSample={() => void openSample('heic', (files) => void open(files), setNote)}
      name={name}
      status={busy ? 'running' : done.length ? 'success' : rows.length ? 'invalid' : 'empty'}
      isEmpty={rows.length === 0 && !busy}
      actionsLabel="Photo actions"
      hint={{
        icon: 'image',
        title: 'Drop HEIC photos here',
        text: 'Up to 30 photos at a time.',
      }}
      choose={{
        label: 'Choose HEIC photos',
        again: 'Choose other photos',
        multiple: true,
        accept: '.heic,.heif,image/heic,image/heif',
        onFiles: (files) => void open(files),
      }}
      onClear={() => {
        setRows([]);
        setNote('');
        setChosen([]);
      }}
      isBusy={!!busy}
      progress={busy}
      headline={note}
      detail={isReady && formatFileSize(done.reduce((sum, r) => sum + r.file.size, 0))}
      main={
        <ToolbarButton
          variant="secondary"
          icon="download"
          disabled={!isReady}
          reason={busy ? 'the photos are being converted' : 'no photo was converted'}
          onClick={() => {
            const [first] = done;
            if (done.length > 1) void downloadAll();
            else if (first) saveBlob(first.file, first.name);
          }}
        >
          {done.length > 1 ? 'Download all as ZIP' : 'Download'}
        </ToolbarButton>
      }
      openIn={
        done.length > 0 && (
          <OpenFilesIn
            isWide
            toolName={name}
            files={done.map((r) => ({ blob: r.file, name: r.name }))}
            disabled={!!busy}
            reason="the photos are being converted"
          />
        )
      }
      messages={<Announcer message={busy ? '' : note} />}
      settings={{
        options: OPTIONS,
        values: { format },
        onChange: (_, value) => {
          const next = value === 'png' ? 'png' : 'jpg';
          setFormat(next);
          if (chosen.length > 0) void open(chosen, next);
        },
        onReset: () => setFormat('jpg'),
        isOnPage: true,
      }}
    >
      <ul className="grid gap-md p-md sm:grid-cols-2 xl:grid-cols-3">
        {rows.map((row) => (
          <li
            key={row.id}
            className="flex min-w-0 flex-col gap-sm rounded-md border border-border p-sm"
            data-heic-row
          >
            {row.file && (
              <div className="flex h-48 items-center justify-center rounded-base bg-surface-muted p-xs">
                <BlobPreview file={row.file} alt={row.name} />
              </div>
            )}
            <div className="flex items-center justify-between gap-sm">
              <span className="min-w-0 text-body-sm wrap-anywhere text-on-surface">
                {row.name}
                {row.problem && <span className="block text-error-fg">{row.problem}</span>}
              </span>
              {row.file && rows.length > 1 && (
                <button
                  type="button"
                  className={buttonClass('secondary', 'sm')}
                  aria-label={`Download ${row.name}`}
                  onClick={() => row.file && saveBlob(row.file, row.name)}
                >
                  <Icon name="download" size={16} />
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </FileStudio>
  );
}
