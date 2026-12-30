import type { PDFDocumentProxy } from 'pdfjs-dist';
import { useId, useState } from 'react';
import {
  boxOf,
  CROP_PAGES,
  type CropPages,
  type Margins,
  marginsOf,
  MM,
  pagesToCrop,
} from '../../engines/pdf-crop';
import { baseName, plural } from '../../engines/pdf-shared';
import { type Box, contentBox, joinBoxes } from '../../workspace/boxes';
import { BoxStage, StageHint } from './BoxStage';
import { BarSelect } from './OptionsBar';
import { ToolbarButton } from './parts';
import type { Deliver } from './OpenFilesIn';
import { type PageSize, PdfEditorShell, usePdfEditor } from './PdfEditorShell';
import { drawPage } from './pdfFiles';
import { PageCanvas } from './PdfParts';

const START: Box = { x: 0.05, y: 0.05, width: 0.9, height: 0.9 };
const SIDES = { left: 'Left', top: 'Top', right: 'Right', bottom: 'Bottom' } as const;
type Side = keyof typeof SIDES;
/** Air around the content, in shares of the page. */
const AIR = 0.012;

async function contentOf(view: PDFDocumentProxy, pages: readonly number[], signal: AbortSignal) {
  const boxes: Box[] = [];
  for (const page of pages) {
    signal.throwIfAborted();
    const canvas = await drawPage(view, page, { side: 700 }, signal);
    const { width, height } = canvas;
    const data = canvas.getContext('2d')?.getImageData(0, 0, width, height).data;
    const box = data && contentBox(data, width, height);
    if (box) boxes.push(box);
    canvas.width = canvas.height = 0;
  }
  const box = joinBoxes(boxes);
  if (!box) return null;
  const [x, y] = [Math.max(0, box.x - AIR), Math.max(0, box.y - AIR)];
  return {
    x,
    y,
    width: Math.min(1, box.x + box.width + AIR) - x,
    height: Math.min(1, box.y + box.height + AIR) - y,
  };
}

export function PdfCropper({ name }: { name: string }) {
  const [box, setBox] = useState(START);
  const [which, setWhich] = useState<CropPages>('all');
  /** What is being typed, which may not be a number yet. */
  const [typed, setTyped] = useState<{ side: Side; text: string } | null>(null);
  const editor = usePdfEditor(() => setBox(START));
  const id = useId();
  const { view, page, size, source } = editor;
  const count = view?.numPages ?? 0;
  const pages = pagesToCrop(which, page, count);
  const margins = size && marginsOf(box, size.width, size.height);

  const change = (next: Box) => {
    editor.setSaid('');
    setBox(next);
  };
  function type(side: Side, text: string, { width, height }: PageSize, old: Margins) {
    setTyped({ side, text });
    const next = boxOf({ ...old, [side]: Number(text) }, width, height);
    if (next) change(next);
  }
  const save = (deliver?: Deliver) =>
    editor.save(
      () => Promise.resolve({ task: 'crop', box, pages }),
      `${baseName(source?.name ?? '')}-cropped.pdf`,
      deliver,
    );
  return (
    <PdfEditorShell
      name={name}
      editor={editor}
      waitsFor={pages.length === 0 ? 'there is no such page' : null}
      onSave={(deliver) => void save(deliver)}
      controls={
        <>
          <BarSelect
            label="Crop"
            value={which}
            onChange={(value) => {
              editor.setSaid('');
              setWhich(value as CropPages);
            }}
          >
            {Object.entries(CROP_PAGES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </BarSelect>
          <ToolbarButton
            icon="fit_screen"
            disabled={!view || !!editor.busy}
            reason="no file yet"
            onClick={() =>
              view &&
              void editor.work('Looking for the edges…', async (signal) => {
                const found = await contentOf(view, pages, signal);
                if (!found) return 'These pages are empty.';
                setBox(found);
                return `White edges marked on ${plural(pages.length, 'page')}.`;
              })
            }
          >
            Trim white edges
          </ToolbarButton>
          <fieldset className="grid w-full grid-cols-2 gap-sm" disabled={!margins}>
            <legend className="pb-xs text-label-md text-on-surface">Cut off, in mm</legend>
            {(Object.entries(SIDES) as [Side, string][]).map(([side, label]) => (
              <span key={side} className="flex items-center justify-between gap-sm">
                <label
                  htmlFor={`${id}-${side}`}
                  className="text-label-md text-on-surface-secondary"
                >
                  {label}
                </label>
                <input
                  id={`${id}-${side}`}
                  type="number"
                  min={0}
                  step={1}
                  className="cdt-field w-20 font-mono tabular-nums"
                  value={
                    typed?.side === side
                      ? typed.text
                      : margins
                        ? String(Math.round(margins[side] * 10) / 10)
                        : ''
                  }
                  onChange={(e) => size && margins && type(side, e.target.value, size, margins)}
                  onBlur={() => setTyped(null)}
                />
              </span>
            ))}
          </fieldset>
        </>
      }
    >
      {(open, { width, height }) => (
        <div className="flex flex-col gap-sm">
          <BoxStage
            isCrop
            boxes={[{ id: 1, box, label: 'Part that stays' }]}
            selected={1}
            onSelect={() => undefined}
            onChange={(_, next) => change(next)}
          >
            <PageCanvas
              view={open}
              page={page}
              side={1200}
              label={`Page ${page}`}
              className="block max-h-[75vh]! lg:max-h-[max(20rem,calc(100dvh-15rem))]!"
            />
          </BoxStage>
          <p className="text-center text-body-sm text-on-surface" data-crop-size>
            New page: {Math.round((box.width * width) / MM)} ×{' '}
            {Math.round((box.height * height) / MM)} mm
          </p>
          <StageHint />
        </div>
      )}
    </PdfEditorShell>
  );
}
