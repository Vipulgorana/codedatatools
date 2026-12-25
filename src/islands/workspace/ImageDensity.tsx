import { printSize, readDensity, writeDensity } from '../../engines/image-density';
import { outputName } from '../../engines/image-output';
import { ImageBatchWorkspace, type ImageBatchConfig } from './ImageBatchWorkspace';
import { drawImage, encodeCanvas, freeCanvas, ImageProblem } from './imageCanvas';

export function ImageDensity({ name }: { name: string }) {
  const config: ImageBatchConfig = {
    toolName: name,
    toolId: 'change-image-dpi',
    icon: 'print',
    maxBytes: 50_000_000,
    zipName: 'images-with-new-dpi',
    options: (values) => [
      {
        type: 'select',
        id: 'dpi',
        label: 'DPI',
        default: '300',
        choices: [
          { value: '300', label: '300 (print)' },
          { value: '200', label: '200' },
          { value: '150', label: '150' },
          { value: '96', label: '96 (Windows)' },
          { value: '72', label: '72 (old standard)' },
          { value: '600', label: '600' },
          { value: 'other', label: 'Another number' },
        ],
      },
      ...(values['dpi'] === 'other'
        ? [
            {
              type: 'number' as const,
              id: 'number',
              label: 'Pixels per inch',
              default: 240,
              min: 1,
              max: 9999,
            },
          ]
        : []),
    ],
    process: async ({ name: file, file: blob, info, image, values }) => {
      const dpi = Number(values['dpi'] === 'other' ? values['number'] : values['dpi']);
      if (!(dpi >= 1)) throw new ImageProblem('Type how many pixels go on one inch.');
      const [width, height] = [image.naturalWidth, image.naturalHeight];
      let bytes = new Uint8Array(await blob.arrayBuffer());
      const before = readDensity(bytes);
      const isOther = info.format !== 'jpeg' && info.format !== 'png';
      if (isOther) {
        // Other formats have no place for it that programs read.
        const canvas = drawImage(image, { width, height });
        const png = await encodeCanvas(canvas, 'png', 1).finally(() => freeCanvas(canvas));
        bytes = new Uint8Array(await png.arrayBuffer());
      }
      const made = writeDensity(bytes, dpi);
      if (!made) throw new ImageProblem('The file is damaged, so its DPI cannot be changed.');
      const format = info.format === 'jpeg' ? 'jpeg' : 'png';
      const [w, h] = printSize(width, height, dpi);
      return {
        file: new Blob([made], { type: `image/${format}` }),
        name: outputName(file, format, `-${dpi}dpi`),
        width,
        height,
        notes: [
          `${before && !isOther ? `Was ${Math.round(before)} dpi, now` : 'Now'} ${dpi} dpi: ${w} × ${h} mm on paper.`,
          ...(isOther ? [`Saved as PNG, because ${info.label} files have no DPI.`] : []),
        ],
      };
    },
  };
  return <ImageBatchWorkspace config={config} />;
}
