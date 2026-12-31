import { useId, useState } from 'react';
import { centered, cropPixels, type Ratio, ratioOf, RATIOS } from '../../engines/image-crop';
import { type Box, toPixels } from '../../workspace/boxes';
import { BoxStage, StageHint } from './BoxStage';
import { drawImage } from './imageCanvas';
import { BarSelect } from './OptionsBar';
import { type Picture, PictureEditorShell, usePictureEditor } from './PictureEditor';
import type { Deliver } from './OpenFilesIn';
import { PictureCanvas } from './PictureCanvas';

const START: Box = { x: 0.1, y: 0.1, width: 0.8, height: 0.8 };
const SIDES = { x: 'Left', y: 'Top', width: 'Width', height: 'Height' } as const;
type Side = keyof typeof SIDES;

export function ImageCropper({ name }: { name: string }) {
  const [box, setBox] = useState(START);
  const [ratio, setRatio] = useState<Ratio>('free');
  /** What is being typed, which may not be a number yet. */
  const [typed, setTyped] = useState<{ side: Side; text: string } | null>(null);
  const id = useId();
  const editor = usePictureEditor((picture) => {
    const shape = picture && ratioOf(ratio, picture.width, picture.height);
    setBox(picture && shape ? centered(shape, picture.width, picture.height) : START);
  });

  const change = (next: Box) => {
    editor.setSaid('');
    setBox(next);
  };
  const { picture } = editor;
  const shape = picture ? ratioOf(ratio, picture.width, picture.height) : null;
  const cut = picture && cropPixels(box, picture.width, picture.height, shape);

  function choose(next: Ratio, { width, height }: Picture) {
    setRatio(next);
    const wanted = ratioOf(next, width, height);
    if (wanted) change(centered(wanted, width, height));
  }
  function type(side: Side, text: string, { width, height }: Picture, old: Box) {
    setTyped({ side, text });
    const value = Math.round(Number(text));
    if (text === '' || !Number.isFinite(value) || value < 0) return;
    const next = { ...old, [side]: value };
    // A fixed shape takes the other side along.
    if (shape && side === 'width') next.height = value / shape;
    if (shape && side === 'height') next.width = value * shape;
    if (next.width < 1 || next.height < 1 || next.width > width || next.height > height) return;
    next.x = Math.min(next.x, width - next.width);
    next.y = Math.min(next.y, height - next.height);
    change({
      x: next.x / width,
      y: next.y / height,
      width: next.width / width,
      height: next.height / height,
    });
  }
  const save = (deliver?: Deliver) =>
    void editor.save(
      ({ image, width, height, read }) => {
        const part = cropPixels(box, width, height, shape);
        return drawImage(image, {
          width: part.width,
          height: part.height,
          crop: part,
          fill: read.info.format === 'jpeg' ? '#ffffff' : null,
        });
      },
      '-cropped',
      deliver,
    );

  return (
    <PictureEditorShell
      name={name}
      editor={editor}
      onSave={save}
      controls={
        picture && cut ? (
          <>
            <BarSelect
              label="Shape"
              value={ratio}
              onChange={(value) => choose(value as Ratio, picture)}
            >
              {Object.entries(RATIOS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </BarSelect>
            <span
              role="group"
              aria-label="Frame, in pixels"
              className="flex flex-wrap gap-sm max-sm:grid max-sm:w-full max-sm:grid-cols-2"
            >
              {(Object.entries(SIDES) as [Side, string][]).map(([side, label]) => (
                <span key={side} className="inline-flex items-center gap-xs">
                  <label
                    htmlFor={`${id}-${side}`}
                    className="text-label-md text-on-surface-secondary max-sm:w-12"
                  >
                    {label}
                  </label>
                  <input
                    id={`${id}-${side}`}
                    type="number"
                    min={0}
                    className="cdt-field w-24 font-mono tabular-nums"
                    value={typed?.side === side ? typed.text : String(cut[side])}
                    onChange={(e) => type(side, e.target.value, picture, cut)}
                    onBlur={() => setTyped(null)}
                  />
                </span>
              ))}
              <span className="hidden self-center text-body-sm text-on-surface-secondary sm:inline">
                px
              </span>
            </span>
          </>
        ) : null
      }
    >
      {(open) => {
        const { width, height } = open;
        const exact = toPixels(box, width, height);
        return (
          <>
            <BoxStage
              isCrop
              boxes={[{ id: 1, box, label: 'Part that stays', isFixedShape: shape !== null }]}
              selected={1}
              onSelect={() => undefined}
              onChange={(_, next) => change(next)}
            >
              <PictureCanvas picture={open} />
            </BoxStage>
            <p className="text-center text-body-sm text-on-surface" data-crop-size>
              New image: {cut?.width ?? exact.width} × {cut?.height ?? exact.height} px
            </p>
            <StageHint />
          </>
        );
      }}
    </PictureEditorShell>
  );
}
