import {
  defaultOutput,
  MAX_OUTPUT_SIDE,
  OUTPUTS,
  outputName,
  type OutputFormat,
} from '../../engines/image-output';
import { FITS, planResize, type Fit } from '../../engines/image-resize';
import imageResizer from '../../registry/tools/image-resizer';
import { ImageBatchWorkspace, type ImageBatchConfig } from './ImageBatchWorkspace';
import { canWriteWebp, drawImage, encodeCanvas, freeCanvas, ImageProblem } from './imageCanvas';

/** Sizes that many sites and programs ask for. */
const SIZES = [
  { value: '1920x1080', label: '1920 × 1080 Full HD' },
  { value: '1200x630', label: '1200 × 630 link preview' },
  { value: '1080x1080', label: '1080 × 1080 square' },
  { value: '1080x1920', label: '1080 × 1920 story' },
  { value: '512x512', label: '512 × 512 app icon' },
];

export function ImageResizer({ name }: { name: string }) {
  const config: ImageBatchConfig = {
    toolName: name,
    toolId: 'image-resizer',
    icon: 'photo_size_select_large',
    maxBytes: imageResizer.limits.hardBytes,
    zipName: 'resized-images',
    options: (values) => {
      const size = values['size'] ?? 'custom';
      const side = (id: string, label: string, start: number, hint?: string) => ({
        type: 'number' as const,
        id,
        label,
        default: start,
        min: 0,
        max: MAX_OUTPUT_SIDE,
        ...(hint ? { hint } : {}),
      });
      return [
        {
          type: 'select',
          id: 'size',
          label: 'Size',
          default: 'custom',
          choices: [
            { value: 'custom', label: 'Width and height' },
            { value: 'percent', label: 'Percent' },
            ...SIZES,
          ],
        },
        ...(size === 'custom'
          ? [
              side('width', 'Width', 1200),
              side('height', 'Height', 0, '0 means that this side follows from the other one.'),
            ]
          : []),
        ...(size === 'percent'
          ? [
              {
                type: 'number' as const,
                id: 'percent',
                label: 'Percent',
                default: 50,
                min: 1,
                max: 1000,
              },
            ]
          : [
              {
                type: 'select' as const,
                id: 'fit',
                label: 'Proportions',
                hint: 'What happens when the shape of the image differs from the size you ask for.',
                default: 'inside',
                choices: Object.entries(FITS).map(([value, label]) => ({ value, label })),
              },
            ]),
        {
          type: 'select',
          id: 'format',
          label: 'Save as',
          default: 'same',
          choices: [
            { value: 'same', label: 'Same format' },
            { value: 'jpeg', label: 'JPEG' },
            { value: 'png', label: 'PNG' },
            ...(canWriteWebp() ? [{ value: 'webp', label: 'WebP' }] : []),
          ],
        },
        {
          type: 'checkbox',
          id: 'noEnlarge',
          label: 'Do not enlarge',
          hint: 'A small image keeps its size, because enlarging only makes it blurry.',
          default: true,
        },
      ];
    },
    process: async ({ name: file, info, image, values }) => {
      const size = String(values['size']);
      const [width = 0, height = 0] = size.includes('x')
        ? size.split('x').map(Number)
        : size === 'custom'
          ? [Number(values['width']), Number(values['height'])]
          : [];
      const plan = planResize(image.naturalWidth, image.naturalHeight, {
        width,
        height,
        percent: size === 'percent' ? Number(values['percent']) : 0,
        fit: (values['fit'] ?? 'inside') as Fit,
        noEnlarge: Boolean(values['noEnlarge']),
      });
      if (!plan.ok) throw new ImageProblem(plan.message);
      const format =
        values['format'] === 'same'
          ? defaultOutput(info.format, canWriteWebp())
          : (values['format'] as OutputFormat);
      const canvas = drawImage(image, { ...plan, fill: format === 'jpeg' ? '#ffffff' : null });
      const made = await encodeCanvas(canvas, format, 0.9).finally(() => freeCanvas(canvas));
      return {
        file: made,
        name: outputName(file, format, `-${plan.width}x${plan.height}`),
        width: plan.width,
        height: plan.height,
        notes: [
          ...(plan.note ? [`${plan.note}: the image is smaller than the size you chose.`] : []),
          ...(values['format'] === 'same' && format !== info.format
            ? [`Saved as ${OUTPUTS[format].label}, because browsers cannot write ${info.label}.`]
            : []),
        ],
      };
    },
  };
  return <ImageBatchWorkspace config={config} />;
}
