import { describe, expect, it } from 'vitest';
import {
  type Box,
  boxBetween,
  contentBox,
  CORNERS,
  dragBox,
  EDGES,
  joinBoxes,
  toPixels,
} from './boxes';

const BOX: Box = { x: 0.2, y: 0.3, width: 0.4, height: 0.2 };
const round = (box: Box) =>
  Object.values(box).map((value: number) => Math.round(value * 1000) / 1000 + 0);

describe('boxes', () => {
  it('moves inside the picture only', () => {
    expect(round(dragBox(BOX, 'move', 0.1, -0.1))).toEqual([0.3, 0.2, 0.4, 0.2]);
    expect(round(dragBox(BOX, 'move', 5, -5))).toEqual([0.6, 0, 0.4, 0.2]);
  });

  it('moves the edges that belong to a handle and no others', () => {
    expect(round(dragBox(BOX, 'n', 0.5, 0.1))).toEqual([0.2, 0.4, 0.4, 0.1]);
    expect(round(dragBox(BOX, 'se', 0.1, 0.1))).toEqual([0.2, 0.3, 0.5, 0.3]);
    expect(round(dragBox(BOX, 'w', -9, 0))).toEqual([0, 0.3, 0.6, 0.2]);
    expect(round(dragBox(BOX, 'e', -9, 0))[2]).toBe(0.01);
  });

  it('keeps the shape and the opposite corner of a picture', () => {
    for (const handle of CORNERS)
      for (const [dx, dy] of [
        [0.3, 0.3],
        [-0.3, 0.1],
        [0.05, -0.9],
        [2, 2],
      ] as const) {
        const box = dragBox(BOX, handle, dx, dy, 2);
        expect(box.width / box.height).toBeCloseTo(2);
        expect(
          Math.min(box.x, box.y, 1 - box.x - box.width, 1 - box.y - box.height),
        ).toBeGreaterThan(-1e-9);
        const corner = (b: Box) => [
          handle.includes('w') ? b.x + b.width : b.x,
          handle.includes('n') ? b.y + b.height : b.y,
        ];
        expect(corner(box)[0]).toBeCloseTo(corner(BOX)[0] as number);
        expect(corner(box)[1]).toBeCloseTo(corner(BOX)[1] as number);
      }
  });

  it('never leaves the picture or turns inside out, wherever a handle goes', () => {
    for (const handle of [...EDGES, ...CORNERS])
      for (const d of [-3, -0.25, 0.25, 3]) {
        const { x, y, width, height } = dragBox(BOX, handle, d, -d);
        expect(x >= 0 && y >= 0 && width > 0 && height > 0).toBe(true);
        expect(x + width <= 1 + 1e-9 && y + height <= 1 + 1e-9).toBe(true);
      }
  });

  it('draws in any direction, joins boxes and rounds to pixels', () => {
    expect(round(boxBetween(0.5, 0.6, 0.2, 1.4))).toEqual([0.2, 0.6, 0.3, 0.4]);
    expect(joinBoxes([])).toBeNull();
    expect(round(joinBoxes([BOX, { x: 0.5, y: 0.1, width: 0.4, height: 0.1 }]) as Box)).toEqual([
      0.2, 0.1, 0.7, 0.4,
    ]);
    expect(toPixels({ x: 0.999, y: 0, width: 0.001, height: 1 }, 100, 50)).toEqual({
      x: 99,
      y: 0,
      width: 1,
      height: 50,
    });
  });

  it('finds what is not background', () => {
    const data = new Uint8ClampedArray(10 * 10 * 4).fill(250);
    expect(contentBox(data, 10, 10)).toBeNull();
    for (const [x, y] of [
      [3, 2],
      [7, 5],
    ] as const)
      data[(y * 10 + x) * 4 + 1] = 0;
    expect(round(contentBox(data, 10, 10) as Box)).toEqual([0.3, 0.2, 0.5, 0.4]);
  });
});
