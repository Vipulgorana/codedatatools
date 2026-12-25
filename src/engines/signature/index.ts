import type { Engine } from '../../workspace/contracts';
import { answer, problem, readSettings } from '../settings-shared';

export const SIGNATURE_CODES = ['SIGNATURE_NO_SIZE'] as const;

/** The width in millimetres of a picture that is `width` pixels wide, printed at `dpi`. */
export const printedWidth = (width: number, dpi = 300) => Math.round((width / dpi) * 25.4);

/** `size=900x300`: how large the signature prints at 300 DPI. */
export const engine: Engine<unknown> = (input) => {
  const found = /^(\d+)x(\d+)$/.exec(readSettings(input)['size'] ?? '');
  if (!found) return problem('SIGNATURE_NO_SIZE', 'Give the size in pixels, such as 900x300.');
  return answer(
    `${found[1]} × ${found[2]} px, ${printedWidth(Number(found[1]))} × ${printedWidth(Number(found[2]))} mm at 300 DPI`,
  );
};
