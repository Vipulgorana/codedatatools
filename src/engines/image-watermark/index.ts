/** Size and places of a text on an image. */
import type { Engine } from '../../workspace/contracts';
import { answer, problem, plural, readSettings } from '../settings-shared';

export const IMAGE_WATERMARK_CODES = ['WATERMARK_NO_TEXT'] as const;

export const PLACES = {
  'bottom-right': 'Bottom right',
  'bottom-left': 'Bottom left',
  'top-right': 'Top right',
  'top-left': 'Top left',
  center: 'Center',
  tiles: 'Repeated',
} as const;
export type Place = keyof typeof PLACES;
export const MARK_COLORS = { '#ffffff': 'White', '#000000': 'Black', '#dc2626': 'Red' } as const;

export interface MarkSpot {
  /** The middle of the text. */
  x: number;
  y: number;
  /** In radians. */
  angle: number;
}

/**
 * `size` is the height of the letters in percent of the shorter side, so that small and large
 * images of one series look the same. A long text is made smaller until it fits.
 */
export function placeMark(
  width: number,
  height: number,
  { place, size, textWidth }: { place: Place; size: number; textWidth: number },
): { fontSize: number; spots: MarkSpot[] } {
  const short = Math.min(width, height);
  const edge = short * 0.03;
  const room = place === 'tiles' ? short * 0.7 : width - 2 * edge;
  const fontSize = Math.max(4, Math.min((short * size) / 100, room / Math.max(textWidth, 0.01)));
  const wide = textWidth * fontSize;
  if (place === 'tiles') {
    const angle = -Math.PI / 6;
    const [stepX, stepY] = [wide + fontSize * 2.5, fontSize * 4.5];
    const reach = Math.hypot(width, height) / 2;
    const spots: MarkSpot[] = [];
    const rows = Math.ceil(reach / stepY);
    const columns = Math.ceil(reach / stepX) + 1;
    for (let row = -rows; row <= rows; row++)
      for (let column = -columns; column <= columns; column++) {
        const [u, v] = [(column + (row % 2 ? 0.5 : 0)) * stepX, row * stepY];
        const x = width / 2 + u * Math.cos(angle) - v * Math.sin(angle);
        const y = height / 2 + u * Math.sin(angle) + v * Math.cos(angle);
        const near = wide / 2;
        if (x > -near && x < width + near && y > -near && y < height + near)
          spots.push({ x, y, angle });
      }
    return { fontSize, spots };
  }
  if (place === 'center') return { fontSize, spots: [{ x: width / 2, y: height / 2, angle: 0 }] };
  const [edgeY, edgeX] = place.split('-');
  return {
    fontSize,
    spots: [
      {
        x: edgeX === 'left' ? edge + wide / 2 : width - edge - wide / 2,
        y: edgeY === 'top' ? edge + fontSize / 2 : height - edge - fontSize / 2,
        angle: 0,
      },
    ],
  };
}

/** `image=4000x3000`, `text=© Ana`, `place=tiles`, `size=5`. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const text = (o['text'] ?? '').trim();
  if (!text) return problem('WATERMARK_NO_TEXT', 'Type the text of the watermark first.');
  const [width = 0, height = 0] = (o['image'] ?? '').split('x').map(Number.parseFloat);
  const { fontSize, spots } = placeMark(width, height, {
    place: (o['place'] ?? 'bottom-right') as Place,
    size: Number(o['size'] ?? 5),
    textWidth: text.length * 0.55,
  });
  return answer(
    `Letters: about ${Math.round(fontSize)} px high`,
    `On the image: ${plural(spots.length, 'time')}`,
  );
};
