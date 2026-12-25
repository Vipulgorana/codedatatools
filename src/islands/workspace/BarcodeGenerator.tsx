import { useState } from 'react';
import { canvasBlob } from '../../lib/canvas-blob';
import { engine, type BarcodeData, type BarcodeFormat } from '../../engines/barcode';
import { buttonClass } from '../../components/ui/variants';
import { Icon } from './Icon';
import { Select } from './OptionsBar';
import { Announcer, Message, WorkspaceFooter } from './parts';

const FORMATS: { value: BarcodeFormat; label: string; sample: string }[] = [
  { value: 'code128', label: 'Code 128 (text and numbers)', sample: 'ORDER-2026-0042' },
  { value: 'ean13', label: 'EAN-13 (products)', sample: '400638133393' },
  { value: 'ean8', label: 'EAN-8 (small products)', sample: '9638507' },
  { value: 'upca', label: 'UPC-A (North American products)', sample: '03600029145' },
  { value: 'code39', label: 'Code 39', sample: 'PART-17' },
];
const MODULE = 3;
const HEIGHT = 150;

/** One rectangle per bar, so that the picture stays sharp at any size. */
function barRects({ modules, quiet }: BarcodeData) {
  return [...modules.matchAll(/1+/g)].map((m) => ({
    x: (quiet + m.index) * MODULE,
    width: m[0].length * MODULE,
  }));
}

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function BarcodeGenerator({ name }: { name: string; sample: string; slug: string }) {
  const [format, setFormat] = useState<BarcodeFormat>('code128');
  const [text, setText] = useState('ORDER-2026-0042');
  const [note, setNote] = useState('');
  const result = engine(text, { format }, { progress: () => undefined });
  const data = result.ok ? (result.data as BarcodeData) : undefined;
  const width = data ? (data.modules.length + 2 * data.quiet) * MODULE : 0;
  const height = HEIGHT + 30;

  const svg = (d: BarcodeData) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="#fff"/>${barRects(
      d,
    )
      .map((r) => `<rect x="${r.x}" y="8" width="${r.width}" height="${HEIGHT - 8}" fill="#000"/>`)
      .join(
        '',
      )}<text x="${width / 2}" y="${HEIGHT + 20}" font-family="monospace" font-size="18" text-anchor="middle" fill="#000">${d.text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</text></svg>`;

  function png(d: BarcodeData) {
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    const context = canvas.getContext('2d');
    if (!context) return;
    context.scale(scale, scale);
    context.fillStyle = '#fff';
    context.fillRect(0, 0, width, height);
    context.fillStyle = '#000';
    for (const r of barRects(d)) context.fillRect(r.x, 8, r.width, HEIGHT - 8);
    context.font = '18px monospace';
    context.textAlign = 'center';
    context.fillText(d.text, width / 2, HEIGHT + 20);
    void canvasBlob(canvas).then((blob) => {
      if (!blob) return;
      save(blob, 'barcode.png');
      setNote('Downloaded barcode.png.');
    });
  }

  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={data ? 'success' : 'invalid'}
    >
      <div className="grid gap-md rounded-md border border-border bg-surface-secondary p-md sm:grid-cols-2">
        <label className="flex flex-col gap-xs text-label-md text-on-surface-secondary">
          Barcode type
          <Select
            className="min-h-control-md w-full"
            value={format}
            onChange={(e) => {
              const next = FORMATS.find((f) => f.value === e.target.value);
              if (!next) return;
              setFormat(next.value);
              setText(next.sample);
              setNote('');
            }}
          >
            {FORMATS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </Select>
        </label>
        <label className="flex flex-col gap-xs text-label-md text-on-surface-secondary">
          Content
          <input
            type="text"
            value={text}
            spellCheck={false}
            className="min-h-control-md rounded-base border border-border-input bg-surface px-md py-xs font-mono text-body-sm text-on-surface"
            onChange={(e) => {
              setText(e.target.value);
              setNote('');
            }}
          />
        </label>
      </div>

      {!data && <Message tone="error" role="alert" title={result.diagnostics[0]?.message ?? ''} />}
      {data && (
        <div className="flex flex-col items-center gap-sm rounded-md border border-border bg-surface-secondary p-md">
          <svg
            role="img"
            aria-label={`Barcode for ${data.text}`}
            viewBox={`0 0 ${width} ${height}`}
            width={width}
            height={height}
            className="h-auto max-w-full"
          >
            {/* Black on white in both themes, because scanners need it. */}
            <rect width={width} height={height} fill="#fff" />
            {barRects(data).map((r) => (
              <rect key={r.x} x={r.x} y={8} width={r.width} height={HEIGHT - 8} fill="#000" />
            ))}
            <text
              x={width / 2}
              y={HEIGHT + 20}
              textAnchor="middle"
              fontFamily="monospace"
              fontSize="18"
              fill="#000"
            >
              {data.text}
            </text>
          </svg>
          <div className="flex flex-wrap gap-sm">
            <button
              type="button"
              className={buttonClass('primary', 'md')}
              onClick={() => png(data)}
            >
              <Icon name="download" size={18} />
              Download PNG
            </button>
            <button
              type="button"
              className={buttonClass('secondary', 'md')}
              onClick={() => {
                save(new Blob([svg(data)], { type: 'image/svg+xml' }), 'barcode.svg');
                setNote('Downloaded barcode.svg.');
              }}
            >
              <Icon name="download" size={18} />
              Download SVG
            </button>
          </div>
        </div>
      )}
      <p className="text-label-sm text-primary">{note}</p>
      <Announcer message={note} />
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
