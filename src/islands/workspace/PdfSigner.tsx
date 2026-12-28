import { useId, useState } from 'react';
import { LETTER_SIZE, type PlacedItem } from '../../engines/pdf-place';
import { baseName } from '../../engines/pdf-shared';
import type { Box } from '../../workspace/boxes';
import { BoxStage, StageHint, type StageBox } from './BoxStage';
import { BarSelect } from './OptionsBar';
import { ToolbarButton } from './parts';
import type { Deliver } from './OpenFilesIn';
import { type PageSize, PdfEditorShell, usePdfEditor } from './PdfEditorShell';
import { PageCanvas } from './PdfParts';
import { PENS, SignaturePad, SignaturePicture, type Signature } from './SignaturePad';

type Item = { id: number; page: number; box: Box } & (
  { kind: 'signature'; signature: Signature } | { kind: 'text'; text: string; color: string }
);
let nextItem = 1;

let ruler: CanvasRenderingContext2D | null = null;
/** Helvetica in the PDF and Arial on the screen have the same widths. */
function textWidth(text: string): number {
  ruler ??= document.createElement('canvas').getContext('2d');
  if (!ruler) return text.length * 0.55;
  ruler.font = '100px Helvetica, Arial, sans-serif';
  return ruler.measureText(text || ' ').width / 100;
}
/** As wide as its text, and never beyond the page. */
function textBox(text: string, box: Pick<Box, 'x' | 'y' | 'height'>, size: PageSize): Box {
  const width = (textWidth(text) * box.height * size.height * LETTER_SIZE * 1.02) / size.width;
  const scale = Math.min(1, 0.96 / width);
  const wide = Math.max(0.01, width * scale);
  return { x: Math.min(box.x, 1 - wide), y: box.y, width: wide, height: box.height * scale };
}

export function PdfSigner({ name }: { name: string }) {
  const [items, setItems] = useState<readonly Item[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [signature, setSignature] = useState<Signature | null>(null);
  const [isDrawing, setDrawing] = useState(false);
  const id = useId();
  const editor = usePdfEditor(() => {
    setItems([]);
    setSelected(null);
    setDrawing(false);
  });
  const { page, view, source, size } = editor;
  const current = items.find((item) => item.id === selected);
  const canAdd = size !== null;

  const change = (next: readonly Item[]) => {
    editor.setSaid('');
    setItems(next);
  };
  /** Things that are added one after the other must not hide each other. */
  const step = (items.filter((item) => item.page === page).length % 6) * 0.05;
  function place(made: Signature) {
    if (!size) return;
    const width = Math.min(0.32, (0.12 * size.height * made.width) / made.height / size.width);
    const height = (width * size.width * made.height) / made.width / size.height;
    const box = { x: 0.58 - step, y: Math.min(0.78 - step, 1 - height), width, height };
    const item = { id: nextItem++, page, box, kind: 'signature' as const, signature: made };
    change([...items, item]);
    setSelected(item.id);
  }
  function addText(text: string) {
    if (!size) return;
    // 14 points high letters.
    const height = 14 / LETTER_SIZE / size.height;
    const box = textBox(text, { x: 0.12, y: 0.8 - step, height }, size);
    const item = { id: nextItem++, page, box, kind: 'text' as const, text, color: '#0f172a' };
    change([...items, item]);
    setSelected(item.id);
  }
  const remove = (gone: number) => {
    change(items.filter((item) => item.id !== gone));
    setSelected(null);
  };
  function onEveryPage(item: Item) {
    const others = Array.from({ length: view?.numPages ?? 0 }, (_, i) => i + 1)
      .filter((number) => number !== item.page)
      .map((number) => ({ ...item, id: nextItem++, page: number }));
    change([...items, ...others]);
    editor.setSaid('The same box is on every page now.');
  }
  const save = (deliver?: Deliver) =>
    editor.save(
      () =>
        Promise.resolve({
          task: 'place',
          items: items
            .filter((item) => item.kind !== 'text' || item.text.trim())
            .map((item): PlacedItem => {
              const { page: number, box } = item;
              return item.kind === 'text'
                ? { page: number, box, kind: 'text', text: item.text, color: item.color }
                : { page: number, box, kind: 'picture', png: item.signature.png };
            }),
        }),
      `${baseName(source?.name ?? '')}-signed.pdf`,
      deliver,
    );

  const boxes = items
    .filter((item) => item.page === page)
    .map((item): StageBox => ({
      id: item.id,
      box: item.box,
      isFixedShape: true,
      label: item.kind === 'text' ? `Text ${item.text}` : 'Signature',
      content:
        item.kind === 'text' ? (
          <span
            className="[container-type:size] pointer-events-none block size-full"
            aria-hidden="true"
          >
            <span
              className="block whitespace-pre [font-family:Helvetica,Arial,sans-serif] text-[length:80cqh] leading-[100cqh]"
              style={{ color: item.color }}
            >
              {item.text}
            </span>
          </span>
        ) : (
          <SignaturePicture picture={item.signature.picture} />
        ),
    }));
  return (
    <PdfEditorShell
      name={name}
      editor={editor}
      waitsFor={items.length === 0 ? 'nothing is on the pages yet' : null}
      onSave={(deliver) => void save(deliver)}
      above={
        isDrawing && (
          <SignaturePad
            onDone={(made) => {
              setSignature(made);
              setDrawing(false);
              place(made);
            }}
            onCancel={() => setDrawing(false)}
            onProblem={(error) => {
              setDrawing(false);
              editor.setProblem(error instanceof Error ? error.message : 'The photo did not open.');
            }}
          />
        )
      }
      controls={
        <>
          <ToolbarButton
            icon="signature"
            variant="secondary"
            disabled={!canAdd || isDrawing}
            reason={isDrawing ? 'sign in the field first' : 'no file yet'}
            onClick={() => (signature ? place(signature) : setDrawing(true))}
          >
            {signature ? 'Add signature again' : 'Add signature'}
          </ToolbarButton>
          {signature && (
            <ToolbarButton icon="draw" disabled={isDrawing} onClick={() => setDrawing(true)}>
              New signature
            </ToolbarButton>
          )}
          <ToolbarButton
            icon="text_fields"
            disabled={!canAdd}
            reason="no file yet"
            onClick={() => addText('Your text')}
          >
            Add text
          </ToolbarButton>
          <ToolbarButton
            icon="calendar_today"
            disabled={!canAdd}
            reason="no file yet"
            onClick={() => addText(new Date().toLocaleDateString())}
          >
            Add date
          </ToolbarButton>
          {current && (
            <span className="flex flex-wrap items-center gap-sm" data-item-controls>
              {current.kind === 'text' && size && (
                <>
                  <label htmlFor={`${id}-text`} className="text-label-md text-on-surface-secondary">
                    Text
                  </label>
                  <input
                    id={`${id}-text`}
                    type="text"
                    autoComplete="off"
                    maxLength={200}
                    className="cdt-field w-56 max-w-full"
                    value={current.text}
                    onChange={(e) => {
                      const text = e.target.value;
                      const box = textBox(text, current.box, size);
                      change(
                        items.map((i) => (i.id === current.id ? { ...current, text, box } : i)),
                      );
                    }}
                  />
                  <BarSelect
                    label="Color"
                    value={current.color}
                    onChange={(color) =>
                      change(items.map((i) => (i.id === current.id ? { ...current, color } : i)))
                    }
                  >
                    {Object.entries(PENS).map(([color, label]) => (
                      <option key={color} value={color}>
                        {label}
                      </option>
                    ))}
                  </BarSelect>
                </>
              )}
              {(view?.numPages ?? 0) > 1 && (
                <ToolbarButton icon="content_copy" onClick={() => onEveryPage(current)}>
                  Put on every page
                </ToolbarButton>
              )}
              <ToolbarButton icon="delete" onClick={() => remove(current.id)}>
                Remove
              </ToolbarButton>
            </span>
          )}
        </>
      }
    >
      {(open) => (
        <div className="flex flex-col gap-sm">
          <BoxStage
            boxClass="hover:outline-1 hover:outline-primary"
            boxes={boxes}
            selected={selected}
            onSelect={setSelected}
            onChange={(changed, box) =>
              change(items.map((item) => (item.id === changed ? { ...item, box } : item)))
            }
            onRemove={remove}
          >
            <PageCanvas
              view={open}
              page={page}
              side={1600}
              label={`Page ${page}`}
              className="block max-h-[90vh]!"
            />
          </BoxStage>
          <StageHint />
        </div>
      )}
    </PdfEditorShell>
  );
}
