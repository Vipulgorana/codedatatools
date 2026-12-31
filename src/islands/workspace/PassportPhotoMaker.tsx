import { useState } from 'react';
import { centered, cropPixels } from '../../engines/image-crop';
import { writeDensity } from '../../engines/image-density';
import { DPI, PHOTO_SIZES, pixels, planSheet, type PhotoSize } from '../../engines/passport-photo';
import type { Box } from '../../workspace/boxes';
import { saveBlob } from '../../workspace/deliver';
import { BoxStage, StageHint } from './BoxStage';
import { drawImage, encodeCanvas, freeCanvas, makeCanvas } from './imageCanvas';
import { BarSelect } from './OptionsBar';
import { ToolbarButton } from './parts';
import { type Deliver, isDownload } from './OpenFilesIn';
import { type Picture, PictureEditorShell, usePictureEditor } from './PictureEditor';
import { PictureCanvas } from './PictureCanvas';

const shapeOf = (size: PhotoSize) => PHOTO_SIZES[size].width / PHOTO_SIZES[size].height;

export function PassportPhotoMaker({ name }: { name: string }) {
  const [size, setSize] = useState<PhotoSize>('35x45');
  const [box, setBox] = useState<Box>({ x: 0.1, y: 0.1, width: 0.8, height: 0.8 });
  const editor = usePictureEditor((picture) => {
    if (picture) setBox(centered(shapeOf(size), picture.width, picture.height));
  });

  /** The framed part at the printed size. */
  const photo = ({ image, width, height }: Picture) =>
    drawImage(image, {
      width: pixels(PHOTO_SIZES[size].width),
      height: pixels(PHOTO_SIZES[size].height),
      crop: cropPixels(box, width, height, shapeOf(size)),
      fill: '#ffffff',
    });

  async function save(isSheet: boolean, deliver: Deliver = saveBlob) {
    const { picture } = editor;
    if (!picture) return;
    const one = photo(picture);
    let canvas = one;
    if (isSheet) {
      const plan = planSheet(size);
      const sheet = makeCanvas(plan.width, plan.height);
      sheet.context.fillStyle = '#ffffff';
      sheet.context.fillRect(0, 0, plan.width, plan.height);
      sheet.context.strokeStyle = '#cbd5e1';
      for (const p of plan.places) {
        sheet.context.drawImage(one, p.x, p.y, p.width, p.height);
        // A thin line to cut along.
        sheet.context.strokeRect(p.x - 0.5, p.y - 0.5, p.width + 1, p.height + 1);
      }
      freeCanvas(one);
      canvas = sheet.canvas;
    }
    const file = await encodeCanvas(canvas, 'jpeg', 0.95).finally(() => freeCanvas(canvas));
    const bytes = new Uint8Array(await file.arrayBuffer());
    const fileName = isSheet ? `photo-sheet-${size}.jpg` : `photo-${size}.jpg`;
    deliver(new Blob([writeDensity(bytes, DPI) ?? bytes], { type: 'image/jpeg' }), fileName);
    if (isDownload(deliver)) editor.setSaid(`Downloaded ${fileName}.`);
  }

  return (
    <PictureEditorShell
      name={name}
      editor={editor}
      onSave={(deliver) => void save(false, deliver)}
      controls={
        <>
          <BarSelect
            label="Photo size"
            value={size}
            onChange={(value) => {
              const next = value as PhotoSize;
              setSize(next);
              editor.setSaid('');
              const { picture } = editor;
              if (picture) setBox(centered(shapeOf(next), picture.width, picture.height));
            }}
          >
            {Object.entries(PHOTO_SIZES).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </BarSelect>
          <ToolbarButton icon="print" variant="secondary" onClick={() => void save(true)}>
            Download print sheet
          </ToolbarButton>
        </>
      }
    >
      {(picture) => (
        <>
          <BoxStage
            isCrop
            boxes={[{ id: 1, box, label: 'Photo frame', isFixedShape: true }]}
            selected={1}
            onSelect={() => undefined}
            onChange={(_, next) => {
              editor.setSaid('');
              setBox(next);
            }}
          >
            <PictureCanvas picture={picture} />
          </BoxStage>
          <p className="text-center text-body-sm text-on-surface" data-photo-size>
            Photo: {pixels(PHOTO_SIZES[size].width)} × {pixels(PHOTO_SIZES[size].height)} px at{' '}
            {DPI} DPI. A 6 × 4 inch sheet holds {planSheet(size).places.length}.
          </p>
          <StageHint />
        </>
      )}
    </PictureEditorShell>
  );
}
