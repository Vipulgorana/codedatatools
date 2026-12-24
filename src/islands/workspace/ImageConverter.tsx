import { conversionNotes } from '../../engines/image-convert';
import { outputName, type OutputFormat } from '../../engines/image-output';
import imageConverter from '../../registry/tools/image-converter';
import { ImageBatchWorkspace, type ImageBatchConfig } from './ImageBatchWorkspace';
import { canWriteWebp, drawImage, encodeCanvas, freeCanvas } from './imageCanvas';

export function ImageConverter({ name }: { name: string }) {
  const config: ImageBatchConfig = {
    toolName: name,
    toolId: 'image-converter',
    icon: 'swap_horiz',
    maxBytes: imageConverter.limits.hardBytes,
    zipName: 'converted-images',
    options: (values) => [
      {
        type: 'select',
        id: 'format',
        label: 'Convert to',
        default: 'jpeg',
        choices: [
          { value: 'jpeg', label: 'JPEG' },
          { value: 'png', label: 'PNG' },
          ...(canWriteWebp() ? [{ value: 'webp', label: 'WebP' }] : []),
        ],
        ...(canWriteWebp() ? {} : { hint: 'This browser cannot write WebP files.' }),
      },
      ...(values['format'] === 'png'
        ? []
        : [
            {
              type: 'number' as const,
              id: 'quality',
              label: 'Quality',
              hint: '90 looks like the original in most photos. Lower values give smaller files.',
              default: 90,
              min: 10,
              max: 100,
            },
          ]),
      ...(values['format'] === 'jpeg'
        ? [
            {
              type: 'select' as const,
              id: 'fill',
              label: 'Background',
              hint: 'JPEG has no transparency, so transparent parts get this color.',
              default: '#ffffff',
              choices: [
                { value: '#ffffff', label: 'White' },
                { value: '#000000', label: 'Black' },
              ],
            },
          ]
        : []),
    ],
    process: async ({ name: file, info, image, values }) => {
      const format = values['format'] as OutputFormat;
      const canvas = drawImage(image, {
        width: image.naturalWidth,
        height: image.naturalHeight,
        fill: format === 'jpeg' ? String(values['fill']) : null,
      });
      const quality = Math.min(100, Math.max(10, Number(values['quality']))) / 100;
      const made = await encodeCanvas(canvas, format, quality).finally(() => freeCanvas(canvas));
      return {
        file: made,
        name: outputName(file, format),
        width: image.naturalWidth,
        height: image.naturalHeight,
        // The loss of fine detail is explained on the page; the list names only surprises.
        notes: conversionNotes(info.format, format).slice(0, -1),
      };
    },
  };
  return <ImageBatchWorkspace config={config} />;
}
