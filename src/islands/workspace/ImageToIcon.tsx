import { buildIcon, ICON_SETS, type IconImage, type IconSet } from '../../engines/image-icon';
import { ImageBatchWorkspace, type ImageBatchConfig } from './ImageBatchWorkspace';
import { drawImage, encodeCanvas, freeCanvas, ImageProblem } from './imageCanvas';

export function ImageToIcon({ name }: { name: string }) {
  const config: ImageBatchConfig = {
    toolName: name,
    toolId: 'png-to-ico',
    icon: 'apps',
    maxBytes: 50_000_000,
    zipName: 'icons',
    options: () => [
      {
        type: 'select',
        id: 'set',
        label: 'Sizes',
        default: 'favicon',
        choices: Object.entries(ICON_SETS).map(([value, { label }]) => ({ value, label })),
      },
      {
        type: 'select',
        id: 'fit',
        label: 'If not square',
        hint: 'An icon is always square.',
        default: 'fit',
        choices: [
          { value: 'fit', label: 'Add edges' },
          { value: 'cut', label: 'Cut sides' },
        ],
      },
    ],
    process: async ({ name: file, image, values }) => {
      const { sizes } = ICON_SETS[values['set'] as IconSet];
      const [w, h] = [image.naturalWidth, image.naturalHeight];
      const images: IconImage[] = [];
      for (const size of sizes) {
        const isCut = values['fit'] === 'cut';
        const scale = isCut ? size / Math.min(w, h) : size / Math.max(w, h);
        const [width, height] = [w, h].map((side) =>
          Math.max(1, Math.min(size, Math.round(side * scale))),
        ) as [number, number];
        const side = Math.min(w, h);
        const drawn = drawImage(image, {
          width,
          height,
          ...(isCut
            ? { crop: { x: (w - side) / 2, y: (h - side) / 2, width: side, height: side } }
            : {}),
        });
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = size;
        const context = canvas.getContext('2d');
        if (!context) throw new ImageProblem('This browser cannot draw the icon.');
        context.drawImage(drawn, Math.floor((size - width) / 2), Math.floor((size - height) / 2));
        freeCanvas(drawn);
        // Large sizes are compressed, as Windows does it. Old programs read only the small ones.
        if (size === 256) {
          const blob = await encodeCanvas(canvas, 'png', 1);
          images.push({ size, png: new Uint8Array(await blob.arrayBuffer()) });
        } else images.push({ size, pixels: context.getImageData(0, 0, size, size).data });
        freeCanvas(canvas);
      }
      const largest = Math.max(...sizes);
      return {
        file: new Blob([buildIcon(images)], { type: 'image/x-icon' }),
        name:
          values['set'] === 'favicon'
            ? 'favicon.ico'
            : `${file.replace(/\.[^./\\]{1,5}$/, '') || 'icon'}.ico`,
        width: largest,
        height: largest,
        notes: [
          ...(sizes.length > 1 ? [`Sizes in the file: ${sizes.join(', ')} px`] : []),
          ...(Math.min(w, h) < largest
            ? [`The image is smaller than ${largest} px, so the largest size looks soft.`]
            : []),
        ],
      };
    },
  };
  return <ImageBatchWorkspace config={config} />;
}
