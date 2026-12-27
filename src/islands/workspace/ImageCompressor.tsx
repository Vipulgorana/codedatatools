import {
  colorsForQuality,
  fitToSize,
  KILOBYTE,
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
    options: (values) => [
      {
        type: 'select',
        id: 'strength',
        label: 'How small?',
        cards: true,
        default: 'medium',
        choices: [
          { value: 'light', label: 'Best looking', hint: 'Larger file' },
          { value: 'medium', label: 'Balanced', hint: 'Good for most uses' },
          { value: 'strong', label: 'Smallest', hint: 'Some loss you may notice' },
          { value: 'size', label: 'Under a size I choose', hint: 'For upload forms, in KB' },
        ],
      },
      ...(values['strength'] === 'size'
        ? [
            {
              type: 'number' as const,
              id: 'target',
              label: 'Max KB',
              hint: 'The largest file you accept.',
              default: 200,
              min: 1,
              max: 100_000,
            },
          ]
        : []),
      {
        type: 'select',
        id: 'format',
        label: 'Save as',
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
      const target = values['strength'] === 'size' ? Number(values['target']) * KILOBYTE : 0;
      const full = { width: image.naturalWidth, height: image.naturalHeight };
      const keep = (reason: string) => ({ file: original, name: file, ...full, notes: [reason] });
      if (target > 0 && original.size <= target && info.format === format)
        return keep('Already under the limit. This is the original file.');

      let made: Encoded;
      if (target > 0) {
        const best = await fitToSize(target, async (quality, scale) => {
          const result = await encode(job, format, quality, scale);
          return { result, size: result.file.size };
        });
        if (!best)
          throw new ImageProblem(
            `This image cannot be made smaller than ${values['target']} KB here. Choose a larger limit.`,
          );
        made = best.result;
      } else {
        const { quality } = STRENGTHS[values['strength'] as Strength] ?? STRENGTHS.medium;
        made = await encode(job, format, quality, 1);
      }
      if (made.file.size >= original.size && info.format === format)
        return keep('Already well compressed. This is the original file.');
      return {
        ...made,
        name: outputName(file, format, '-compressed'),
        notes:
          made.width < full.width
            ? ['The image also has fewer pixels, because lower quality alone was not enough.']
            : [],
      };
    },
  };
  return <ImageBatchWorkspace config={config} />;
}
