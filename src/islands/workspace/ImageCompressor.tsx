import {
  colorsForQuality,
  fitToRange,
  sizeRange,
  STRENGTHS,
  type Strength,
} from '../../engines/image-compress';
import { defaultOutput, outputName, type OutputFormat } from '../../engines/image-output';
import imageCompressor from '../../registry/tools/image-compressor';
import { ImageBatchWorkspace, type ImageBatchConfig, type ImageJob } from './ImageBatchWorkspace';
import {
  canWriteWebp,
  drawImage,
  encodeCanvas,
  encodePalette,
  freeCanvas,
  ImageProblem,
} from './imageCanvas';

/** Safari on the iPhone draws no more than this. */
const MAX_ENLARGED_PIXELS = 16_000_000;

interface Encoded {
  file: Blob;
  width: number;
  height: number;
}

async function encode(
  { image, signal }: ImageJob,
  format: OutputFormat,
  quality: number,
  scale: number,
): Promise<Encoded> {
  if (signal.aborted) throw new ImageProblem('Stopped');
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = drawImage(image, { width, height, fill: format === 'jpeg' ? '#ffffff' : null });
  try {
    const file =
      format === 'png'
        ? await encodePalette(canvas, colorsForQuality(quality), signal)
        : await encodeCanvas(canvas, format, quality);
    return { file, width, height };
  } finally {
    freeCanvas(canvas);
  }
}

export function ImageCompressor({ name }: { name: string }) {
  const config: ImageBatchConfig = {
    toolName: name,
    toolId: 'image-compressor',
    icon: 'compress',
    maxBytes: imageCompressor.limits.hardBytes,
    zipName: 'compressed-images',
    // A limit replaces the quality, and choosing a quality removes the limit.
    adjust: (values, changed) => (changed === 'strength' ? { ...values, limit: 0 } : values),
    options: (values) => [
      {
        type: 'number',
        id: 'limit',
        label: 'Make it smaller than',
        hint: 'Type the limit your form gives.',
        default: 0,
        min: 0,
        max: 100_000,
        blank: 'e.g. 100',
        unit: 'KB',
        quick: [20, 50, 100, 200, 500],
        isMain: true,
      },
      {
        type: 'select',
        id: 'strength',
        label: 'Or pick a quality',
        buttons: true,
        isMain: true,
        isIdle: Number(values['limit']) > 0,
        default: 'medium',
        choices: [
          { value: 'light', label: 'Best looking', hint: 'Larger file' },
          { value: 'medium', label: 'Balanced', hint: 'Good for most uses' },
          { value: 'strong', label: 'Smallest', hint: 'Some loss you may notice' },
        ],
      },
      {
        type: 'number',
        id: 'least',
        label: 'Not smaller than',
        hint: 'Only if your form also names a smallest size. It works together with the limit above.',
        default: 0,
        min: 0,
        max: 100_000,
        blank: 'None',
        unit: 'KB',
        isOff: !(Number(values['limit']) > 0),
      },
      {
        type: 'select',
        id: 'format',
        label: 'Save as',
        hint: 'WebP files are often the smallest, but not every form accepts them.',
        default: 'same',
        choices: [
          { value: 'same', label: 'Same format' },
          { value: 'jpeg', label: 'JPEG' },
          ...(canWriteWebp() ? [{ value: 'webp', label: 'WebP' }] : []),
        ],
      },
    ],
    process: async (job) => {
      const { info, image, values, name: file, file: original } = job;
      const format =
        values['format'] === 'same'
          ? defaultOutput(info.format, canWriteWebp())
          : (values['format'] as OutputFormat);
      const range =
        Number(values['limit']) > 0
          ? sizeRange(Number(values['least']), Number(values['limit']))
          : undefined;
      if (range === null)
        throw new ImageProblem('The smallest size is above the limit. Swap the two numbers.');
      const full = { width: image.naturalWidth, height: image.naturalHeight };
      const keep = (reason: string) => ({ file: original, name: file, ...full, notes: [reason] });
      if (
        range &&
        original.size <= range.max &&
        original.size >= range.min &&
        info.format === format
      )
        return keep(
          range.min > 0
            ? 'Already between the two sizes. This is the original file.'
            : 'Already under the limit. This is the original file.',
        );

      let made: Encoded;
      if (range) {
        const best = await fitToRange(
          range.min,
          range.max,
          async (quality, scale) => {
            const result = await encode(job, format, quality, scale);
            return { result, size: result.file.size };
          },
          Math.sqrt(MAX_ENLARGED_PIXELS / (full.width * full.height)),
        );
        if ('problem' in best)
          throw new ImageProblem(
            best.problem === 'too-large'
              ? `This image cannot be made smaller than ${values['limit']} KB here. Choose a larger limit.`
              : best.problem === 'too-small'
                ? `This image cannot be brought up to ${values['least']} KB here. Start from a larger picture, or save it as another format.`
                : 'No version of this image falls between the two sizes. Leave more room between them.',
          );
        made = best.found.result;
      } else {
        const { quality } = STRENGTHS[values['strength'] as Strength] ?? STRENGTHS.medium;
        made = await encode(job, format, quality, 1);
      }
      if (!range && made.file.size >= original.size && info.format === format)
        return keep('Already well compressed. This is the original file.');
      return {
        ...made,
        name: outputName(file, format, '-compressed'),
        notes:
          made.width < full.width
            ? ['The image also has fewer pixels, because lower quality alone was not enough.']
            : made.width > full.width
              ? [
                  'The image has more pixels now, because the best quality alone was below your smallest size. It shows no more detail than before.',
                ]
              : [],
      };
    },
  };
  return <ImageBatchWorkspace config={config} />;
}
