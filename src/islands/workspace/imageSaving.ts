/** The "Save as" setting that several image tools share, and how they write their result. */
import { defaultOutput, OUTPUTS, outputName, type OutputFormat } from '../../engines/image-output';
import type { ImageInfo } from '../../engines/image-shared';
import type { ImageJob, MadeImage } from './ImageBatchWorkspace';
import { canWriteWebp, encodeCanvas, freeCanvas } from './imageCanvas';
import type { SelectOption } from './OptionsBar';

export const saveAs = (): SelectOption => ({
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
});

export function outputOf(info: ImageInfo, chosen: string, needsAlpha = false): OutputFormat {
  const format =
    chosen === 'same' ? defaultOutput(info.format, canWriteWebp()) : (chosen as OutputFormat);
  return needsAlpha && format === 'jpeg' ? 'png' : format;
}

/** Writes the canvas and gives its memory back. */
export async function finishImage(
  canvas: HTMLCanvasElement,
  format: OutputFormat,
  { name, info }: Pick<ImageJob, 'name' | 'info'>,
  suffix: string,
  notes: readonly string[] = [],
): Promise<MadeImage> {
  const { width, height } = canvas;
  const file = await encodeCanvas(canvas, format, 0.93).finally(() => freeCanvas(canvas));
  const isOther = format !== info.format && !['jpeg', 'png'].includes(info.format);
  return {
    file,
    name: outputName(name, format, suffix),
    width,
    height,
    notes: [
      ...notes,
      ...(isOther ? [`Saved as ${OUTPUTS[format].label} instead of ${info.label}.`] : []),
    ],
  };
}
