import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { TextItem } from 'pdfjs-dist/types/src/display/api';
import { useId, useState } from 'react';
import { findText, type PlacedText } from '../../engines/pdf-redact';
import type { PagePicture } from '../../engines/pdf-redact/apply';
import { baseName, plural } from '../../engines/pdf-shared';
import { type Box, toPixels } from '../../workspace/boxes';
import { buttonClass } from '../../components/ui/variants';
import { BoxStage, StageHint } from './BoxStage';
import { encodeCanvas, freeCanvas } from './imageCanvas';
import { ToolbarButton } from './parts';
import type { Deliver } from './OpenFilesIn';
import { PdfEditorShell, usePdfEditor } from './PdfEditorShell';
import { drawPage } from './pdfFiles';
import { PageCanvas } from './PdfParts';

interface Mark {
  id: number;
  page: number;
  box: Box;
}
let nextMark = 1;
const DPI = 200;
const MAX_SIDE = 5000;

/** The texts of a page as seen, in points from its top left corner. */
async function textsOf(view: PDFDocumentProxy, number: number) {
  const page = await view.getPage(number);
  const { transform: t, width, height } = page.getViewport({ scale: 1 });
  const [ta = 1, tb = 0, tc = 0, td = 1, te = 0, tf = 0] = t as number[];
  const { items } = await page.getTextContent();
  const texts = items
    .filter((item): item is TextItem => 'str' in item && item.str.trim() !== '')
    .map((item): PlacedText => {
      const [a = 1, b = 0, c = 0, d = 1, e = 0, f = 0] = item.transform as number[];
      return {
        text: item.str,
        x: ta * e + tc * f + te,
        y: tb * e + td * f + tf,
        angle: Math.atan2(tb * a + td * b, ta * a + tc * b),
        width: item.width,
        height: Math.hypot(c, d) || item.height,
      };
    });
  return { texts, width, height };
}

async function pictureOf(
  view: PDFDocumentProxy,
  page: number,
  boxes: readonly Box[],
  signal: AbortSignal,
): Promise<PagePicture> {
  const natural = (await view.getPage(page)).getViewport({ scale: 1 });
  const scale = Math.min(DPI / 72, MAX_SIDE / Math.max(natural.width, natural.height));
  const canvas = await drawPage(view, page, { scale }, signal);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('no canvas');
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.fillStyle = '#000000';
  for (const box of boxes) {
    const { x, y, width, height } = toPixels(box, canvas.width, canvas.height);
    // One pixel more on each side, so that no gray edge of a letter is left.
    context.fillRect(x - 1, y - 1, width + 2, height + 2);
  }
  const blob = await encodeCanvas(canvas, 'jpeg', 0.9);
  freeCanvas(canvas);
  return { page, jpeg: new Uint8Array(await blob.arrayBuffer()) };
}

export function PdfRedactor({ name }: { name: string }) {
  const [marks, setMarks] = useState<readonly Mark[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const id = useId();
  const editor = usePdfEditor(() => {
    setMarks([]);
    setSelected(null);
  });
  const { page, view, source } = editor;
  const pages = [...new Set(marks.map((m) => m.page))].sort((a, b) => a - b);

  const change = (next: readonly Mark[]) => {
    editor.setSaid('');
    setMarks(next);
  };
  function addMark(box: Box) {
    const mark = { id: nextMark++, page, box };
    change([...marks, mark]);
    setSelected(mark.id);
  }
  const remove = (gone: number) => {
    change(marks.filter((m) => m.id !== gone));
    setSelected(null);
  };
  const find = () =>
    view &&
    editor.work('Searching…', async (signal) => {
      const found: Mark[] = [];
      let letters = 0;
      for (let number = 1; number <= view.numPages; number++) {
        signal.throwIfAborted();
        const { texts, width, height } = await textsOf(view, number);
        letters += texts.length;
        for (const { x, y, ...rest } of findText(texts, query)) {
          const [left, top] = [Math.max(0, x / width), Math.max(0, y / height)];
          const box = {
            x: left,
            y: top,
            width: Math.min(1, (x + rest.width) / width) - left,
            height: Math.min(1, (y + rest.height) / height) - top,
          };
          const isKnown = marks.some(
            (m) =>
              m.page === number && Math.abs(m.box.x - box.x) + Math.abs(m.box.y - box.y) < 0.001,
          );
          if (box.width > 0 && box.height > 0 && !isKnown)
            found.push({ id: nextMark++, page: number, box });
        }
      }
      if (found.length === 0)
        return letters === 0
          ? 'This PDF has no text to search, probably because it is a scan. Draw the boxes by hand.'
          : `“${query.trim()}” is not in the text of this PDF, or it is covered already.`;
      setMarks([...marks, ...found]);
      const places = new Set(found.map((m) => m.page));
      if (!places.has(page)) editor.setPage(found[0]?.page ?? page);
      return `Covered ${plural(found.length, 'place')} on ${plural(places.size, 'page')}. Look through the pages before you save.`;
    });
  const save = (deliver?: Deliver) =>
    editor.save(
      async ({ view: open }, signal) => {
        const pictures: PagePicture[] = [];
        for (const number of pages) {
          const boxes = marks.filter((m) => m.page === number).map((m) => m.box);
          pictures.push(await pictureOf(open, number, boxes, signal));
        }
        return { task: 'redact', pictures };
      },
      `${baseName(source?.name ?? '')}-redacted.pdf`,
      deliver,
    );

  return (
    <PdfEditorShell
      name={name}
      editor={editor}
      waitsFor={marks.length === 0 ? 'nothing is covered yet' : null}
      onSave={(deliver) => void save(deliver)}
      controls={
        <>
          <ToolbarButton
            icon="add_box"
            variant="secondary"
            disabled={!view}
            reason="no file yet"
            onClick={() => addMark({ x: 0.3, y: 0.4, width: 0.4, height: 0.05 })}
          >
            Add box
          </ToolbarButton>
          <ToolbarButton
            icon="delete"
            disabled={selected === null}
            reason="no box is selected"
            onClick={() => selected !== null && remove(selected)}
          >
            Remove box
          </ToolbarButton>
          <form
            className="flex flex-wrap items-center gap-sm"
            onSubmit={(e) => {
              e.preventDefault();
              if (query.trim()) void find();
            }}
          >
            <label htmlFor={`${id}-find`} className="text-label-md text-on-surface-secondary">
              Cover every
            </label>
            <input
              id={`${id}-find`}
              type="text"
              autoComplete="off"
              className="cdt-field w-48 max-w-full"
              placeholder="Name or number"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button
              type="submit"
              className={buttonClass('secondary', 'sm')}
              aria-disabled={view ? undefined : 'true'}
            >
              Find and cover
            </button>
          </form>
          <span className="text-body-sm text-on-surface" data-mark-summary>
            {marks.length > 0 &&
              `${plural(marks.length, 'box').replace('boxs', 'boxes')} on ${plural(pages.length, 'page')}`}
          </span>
        </>
      }
    >
      {(open) => (
        <div className="flex flex-col gap-sm">
          <BoxStage
            boxClass="bg-black/85 border border-black"
            boxes={marks
              .filter((m) => m.page === page)
              .map((m, i) => ({ id: m.id, box: m.box, label: `Box ${i + 1}` }))}
            selected={selected}
            onSelect={setSelected}
            onChange={(changed, box) =>
              change(marks.map((m) => (m.id === changed ? { ...m, box } : m)))
            }
            onDraw={addMark}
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
          <StageHint>With a mouse, draw boxes over what nobody should read.</StageHint>
        </div>
      )}
    </PdfEditorShell>
  );
}
