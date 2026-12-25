/** A rectangle on a picture or page, in shares of its size (0 to 1) from the top left corner. */
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}
/** The edges that a handle moves, for example "nw". "move" takes the whole box along. */
export type Handle = 'move' | 'n' | 'e' | 's' | 'w' | 'nw' | 'ne' | 'sw' | 'se';
export const EDGES: readonly Handle[] = ['n', 'e', 's', 'w'];
export const CORNERS: readonly Handle[] = ['nw', 'ne', 'sw', 'se'];

const between = (value: number, low: number, high: number) => Math.max(low, Math.min(value, high));
export const SMALLEST = 0.01;

/**
 * The box after a handle was dragged by dx, dy. With `ratio` (width by height, in shares) the
 * opposite corner stays where it is and the shape is kept.
 */
export function dragBox(box: Box, handle: Handle, dx: number, dy: number, ratio?: number): Box {
  if (handle === 'move')
    return {
      ...box,
      x: between(box.x + dx, 0, 1 - box.width),
      y: between(box.y + dy, 0, 1 - box.height),
    };
  const [right, bottom] = [box.x + box.width, box.y + box.height];
  const [isWest, isNorth] = [handle.includes('w'), handle.includes('n')];
  if (ratio) {
    const wide = box.width + (isWest ? -dx : dx);
    const high = box.height + (isNorth ? -dy : dy);
    const room = Math.min(isWest ? right : 1 - box.x, (isNorth ? bottom : 1 - box.y) * ratio);
    const width = between(Math.max(wide, high * ratio), Math.min(SMALLEST, room), room);
    const height = width / ratio;
    return {
      x: isWest ? right - width : box.x,
      y: isNorth ? bottom - height : box.y,
      width,
      height,
    };
  }
  const left = isWest ? between(box.x + dx, 0, right - SMALLEST) : box.x;
  const top = isNorth ? between(box.y + dy, 0, bottom - SMALLEST) : box.y;
  const end = handle.includes('e') ? between(right + dx, left + SMALLEST, 1) : right;
  const low = handle.includes('s') ? between(bottom + dy, top + SMALLEST, 1) : bottom;
  return { x: left, y: top, width: end - left, height: low - top };
}

/** From one corner to the other, in any direction. */
export function boxBetween(ax: number, ay: number, bx: number, by: number): Box {
  const [x1, x2] = [between(Math.min(ax, bx), 0, 1), between(Math.max(ax, bx), 0, 1)];
  const [y1, y2] = [between(Math.min(ay, by), 0, 1), between(Math.max(ay, by), 0, 1)];
  return { x: x1, y: y1, width: x2 - x1, height: y2 - y1 };
}

export function joinBoxes(boxes: readonly Box[]): Box | null {
  if (boxes.length === 0) return null;
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  return {
    x,
    y,
    width: Math.max(...boxes.map((b) => b.x + b.width)) - x,
    height: Math.max(...boxes.map((b) => b.y + b.height)) - y,
  };
}

/** In whole pixels, never outside, and at least one pixel in each direction. */
export function toPixels(box: Box, width: number, height: number): Box {
  const x = between(Math.round(box.x * width), 0, width - 1);
  const y = between(Math.round(box.y * height), 0, height - 1);
  return {
    x,
    y,
    width: between(Math.round((box.x + box.width) * width), x + 1, width) - x,
    height: between(Math.round((box.y + box.height) * height), y + 1, height) - y,
  };
}

/** The part that is not empty. The color of the top left pixel counts as empty. Null: all is. */
export function contentBox(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  tolerance = 24,
): Box | null {
  const isInk = (at: number) => {
    for (let c = 0; c < 4; c++)
      if (Math.abs((data[at + c] as number) - (data[c] as number)) > tolerance) return true;
    return false;
  };
  let [left, right, top, bottom] = [width, -1, -1, -1];
  for (let y = 0; y < height; y++) {
    const row = y * width * 4;
    let first = 0;
    while (first < width && !isInk(row + first * 4)) first += 1;
    if (first === width) continue;
    let last = width - 1;
    while (!isInk(row + last * 4)) last -= 1;
    left = Math.min(left, first);
    right = Math.max(right, last);
    if (top < 0) top = y;
    bottom = y;
  }
  if (right < 0) return null;
  return {
    x: left / width,
    y: top / height,
    width: (right - left + 1) / width,
    height: (bottom - top + 1) / height,
  };
}
