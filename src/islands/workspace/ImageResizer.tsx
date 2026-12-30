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
import {
  canWriteWebp,
  drawImage,
  encodeCanvas,
  freeCanvas,
  ImageProblem,
  sampleImage,
} from './imageCanvas';

/** Sizes that many sites and programs ask for. They only fill in the width and height. */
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
    // Larger than the first width, so that the sample shows a change.
    sample: () => sampleImage('harbour'),
    adjust: (values, changed) => {
      if (changed === 'percent') return { ...values, width: 0, height: 0, preset: 'none' };
      if (changed !== 'preset')
        return changed === 'width' || changed === 'height'
          ? { ...values, percent: 0, preset: 'none' }
          : values;
      if (values['preset'] === 'none') return values;
      const [width = 0, height = 0] = String(values['preset']).split('x').map(Number);
      return { ...values, width, height, percent: 0 };
    },
    options: (values) => {
      const side = (id: string, label: string, start: number) => ({
        type: 'number' as const,
        id,
        label,
        heading: 'New size',
        unit: id === 'width' ? '×' : 'px',
        blank: 'Automatic',
        isMain: true,
        default: start,
        min: 0,
        max: MAX_OUTPUT_SIDE,
      });
      return [
        side('width', 'Width', 1200),
        side('height', 'Height', 0),
        {
          type: 'select',
          id: 'preset',
          label: 'Common size',
          hint: 'Fills in the width and height for you.',
          default: 'none',
          choices: [{ value: 'none', label: 'Choose one' }, ...SIZES],
        },
        {
          type: 'number',
          id: 'percent',
          label: 'Or in percent',
          hint: '50 makes both sides half as long. It replaces the width and height.',
          default: 0,
          min: 0,
          max: 1000,
          blank: 'None',
          unit: '%',
        },
        {
          type: 'select',
          id: 'fit',
          label: 'Proportions',
          hint: 'What happens when you set both sides and the shape of the image differs.',
          default: 'inside',
          isOff: !(Number(values['width']) > 0 && Number(values['height']) > 0),
          choices: Object.entries(FITS).map(([value, label]) => ({ value, label })),
        },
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
      const [width, height, percent] = ['width', 'height', 'percent'].map((id) =>
        Number(values[id]),
      );
      const plan = planResize(image.naturalWidth, image.naturalHeight, {
        width: width ?? 0,
        height: height ?? 0,
        // With every field empty, for example while typing, the image keeps its size.
        percent: percent || (width || height ? 0 : 100),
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
