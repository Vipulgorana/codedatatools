import { useRef, useState } from 'react';
import { HIDE_WAYS, type HideWay } from '../../engines/image-hide';
import type { Box } from '../../workspace/boxes';
import { BoxStage, StageHint } from './BoxStage';
import { BarSelect } from './OptionsBar';
import { ToolbarButton } from './parts';
import { hideParts, PictureCanvas } from './PictureCanvas';
import { drawWhole, PictureEditorShell, usePictureEditor } from './PictureEditor';
import type { Deliver } from './OpenFilesIn';

interface Item {
  id: number;
  box: Box;
}
const STRENGTHS = { 25: 'Light', 50: 'Medium', 90: 'Strong' } as const;

export function ImageBlurrer({ name }: { name: string }) {
  const [items, setItems] = useState<Item[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [way, setWay] = useState<HideWay>('blur');
  const [strength, setStrength] = useState(50);
  const nextId = useRef(1);
  const editor = usePictureEditor(() => {
    setItems([]);
    setSelected(null);
  });

  function add(box: Box) {
    const item = { id: nextId.current++, box };
    editor.setSaid('');
    setItems((list) => [...list, item]);
    setSelected(item.id);
  }
  function remove(id: number) {
    editor.setSaid('');
    setItems((list) => list.filter((i) => i.id !== id));
    setSelected(null);
  }
  const boxes = items.map((i) => i.box);
  const save = (deliver?: Deliver) =>
    void editor.save(
      (picture) => {
        const canvas = drawWhole(picture);
        hideParts(canvas, boxes, way, strength);
        return canvas;
      },
      '-blurred',
      deliver,
    );

  return (
    <PictureEditorShell
      name={name}
      editor={editor}
      onSave={save}
      waitsFor={items.length === 0 ? 'no box on the image yet' : null}
      controls={
        <>
          <ToolbarButton
            variant="secondary"
            icon="blur_on"
            onClick={() => add({ x: 0.35, y: 0.4, width: 0.3, height: 0.2 })}
          >
            Add box
          </ToolbarButton>
          <ToolbarButton
            icon="close"
            disabled={selected === null}
            reason="no box is selected"
            onClick={() => selected !== null && remove(selected)}
          >
            Remove box
          </ToolbarButton>
          <BarSelect label="Hide with" value={way} onChange={(v) => setWay(v as HideWay)}>
            {Object.entries(HIDE_WAYS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </BarSelect>
          {way !== 'black' && (
            <BarSelect
              label="Strength"
              value={String(strength)}
              onChange={(v) => setStrength(Number(v))}
            >
              {Object.entries(STRENGTHS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </BarSelect>
          )}
        </>
      }
    >
      {(picture) => (
        <>
          <BoxStage
            boxes={items.map((i, n) => ({ ...i, label: `Hidden part ${n + 1}` }))}
            selected={selected}
            onSelect={setSelected}
            onChange={(id, box) => {
              editor.setSaid('');
              setItems((list) => list.map((i) => (i.id === id ? { id, box } : i)));
            }}
            onDraw={add}
            onRemove={remove}
          >
            <PictureCanvas picture={picture} boxes={boxes} way={way} strength={strength} />
          </BoxStage>
          <StageHint>Drag over a face or a line of text to hide it, or select Add box.</StageHint>
        </>
      )}
    </PictureEditorShell>
  );
}
