/** The picture of an editor, drawn small enough to stay quick. */
import { useEffect, useRef } from 'react';
import { hide, type HideWay } from '../../engines/image-hide';
import { type Box, toPixels } from '../../workspace/boxes';
import type { Picture } from './PictureEditor';

export const PREVIEW_SIDE = 1400;

/** Hides the parts of a canvas that the boxes cover. */
export function hideParts(
  canvas: HTMLCanvasElement,
  boxes: readonly Box[],
  way: HideWay,
  strength: number,
) {
  const context = canvas.getContext('2d');
  if (!context) return;
  for (const box of boxes) {
    const { x, y, width, height } = toPixels(box, canvas.width, canvas.height);
    const part = context.getImageData(x, y, width, height);
    hide(part.data, width, height, way, strength);
    context.putImageData(part, x, y);
  }
}

export function PictureCanvas({
  picture,
  boxes,
  way = 'blur',
  strength = 50,
}: {
  picture: Picture;
  boxes?: readonly Box[];
  way?: HideWay;
  strength?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const key = JSON.stringify(boxes ?? []);
  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const scale = Math.min(1, PREVIEW_SIDE / Math.max(picture.width, picture.height));
    canvas.width = Math.max(1, Math.round(picture.width * scale));
    canvas.height = Math.max(1, Math.round(picture.height * scale));
    context.drawImage(picture.image, 0, 0, canvas.width, canvas.height);
    hideParts(canvas, JSON.parse(key) as Box[], way, strength);
  }, [picture, key, way, strength]);
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={`Preview of ${picture.name}`}
      className="block h-auto max-h-[75vh] lg:max-h-[max(15rem,calc(100dvh-18.5rem))] max-w-full bg-image-checker"
    />
  );
}
