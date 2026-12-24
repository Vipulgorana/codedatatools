/** What is lost when an image changes its format. The drawing itself is done by the browser. */
import type { Engine } from '../../workspace/contracts';
import type { ImageFormat } from '../image-shared';
import { OUTPUTS, type OutputFormat } from '../image-output';
import { parseDocConfigInput } from '../random-shared';

export const CONVERT_CODES = ['CONVERT_UNKNOWN_FORMAT'] as const;

const INPUT_LABELS: Record<Exclude<ImageFormat, 'svg'>, string> = {
  png: 'PNG',
  jpeg: 'JPEG',
  gif: 'GIF',
  webp: 'WebP',
  bmp: 'BMP',
  ico: 'ICO',
  avif: 'AVIF',
};
/** Formats that can have transparent parts. */
const TRANSPARENT = new Set<ImageFormat>(['png', 'gif', 'webp', 'ico', 'avif']);
/** Formats that can hold more than one picture. */
const SEVERAL = new Set<ImageFormat>(['gif', 'webp', 'avif', 'ico']);

/** One line for each thing the visitor should know, most important first. */
export function conversionNotes(from: ImageFormat, to: OutputFormat): string[] {
  const notes: string[] = [];
  if (to === 'jpeg' && TRANSPARENT.has(from))
    notes.push('Transparent parts get the background color.');
  if (SEVERAL.has(from))
    notes.push(
      from === 'ico' ? 'One of the icon sizes is used.' : 'An animation becomes a still image.',
    );
  if (to === 'png') notes.push('No further loss of quality.');
  else notes.push(`${OUTPUTS[to].label} leaves out fine detail to save space.`);
  return notes;
}

/** `from=png to=jpeg` lists what changes. */
export const engine: Engine<unknown> = (input) => {
  const { from = '', to = '' } = parseDocConfigInput(input);
  if (!Object.hasOwn(INPUT_LABELS, from) || !Object.hasOwn(OUTPUTS, to))
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'CONVERT_UNKNOWN_FORMAT',
          message: 'This format cannot be read or written here.',
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  const [source, target] = [from as keyof typeof INPUT_LABELS, to as OutputFormat];
  return {
    ok: true,
    output: [
      `${INPUT_LABELS[source]} to ${OUTPUTS[target].label}:`,
      ...conversionNotes(source, target),
    ].join('\n'),
    diagnostics: [],
  };
};
