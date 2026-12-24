import type { EngineContext } from '../../workspace/contracts';

/** A run of tokens: `a` positions for equal and deleted ones, `b` positions for equal and inserted ones. */
export interface DiffRun {
  kind: 'equal' | 'insert' | 'delete';
  aFrom: number;
  aTo: number;
  bFrom: number;
  bTo: number;
}

interface Range {
  aStart: number;
  aEnd: number;
  bStart: number;
  bEnd: number;
}

/**
 * Linear-space Myers `O((N+M)D)` middle-snake solver (`O(D)` stack + `O(D)` int buffers).
 * Returns edit script as index runs on `aKeys` / `bKeys`, or `'EDIT_LIMIT'` if `D > maxD`.
 */
export function myersDiffIndices(
  aKeys: readonly string[],
  bKeys: readonly string[],
  maxD: number,
  ctx?: EngineContext,
):
  | {
      ok: true;
      edits: DiffRun[];
    }
  | { ok: false } {
  const result: DiffRun[] = [];

  function findMiddleSnake(
    aStart: number,
    aEnd: number,
    bStart: number,
    bEnd: number,
  ): { x: number; y: number; u: number; v: number } | null {
    const N = aEnd - aStart;
    const M = bEnd - bStart;
    const delta = N - M;
    const odd = (delta & 1) !== 0;
    const maxStep = Math.min(Math.ceil((N + M) / 2), maxD);
    const offset = maxStep + 1;
    const vLen = 2 * offset + 2;
    const vf = new Int32Array(vLen);
    const vb = new Int32Array(vLen);
    vf.fill(-1);
    vb.fill(-1);
    vf[offset + 1] = 0;
    vb[offset + 1] = 0;

    for (let d = 0; d <= maxStep; d++) {
      if ((d & 63) === 0) ctx?.progress(d, maxStep);
      // Forward pass
      for (let k = -d; k <= d; k += 2) {
        const kOff = k + offset;
        let x =
          k === -d || (k !== d && (vf[kOff - 1] ?? 0) < (vf[kOff + 1] ?? 0))
            ? (vf[kOff + 1] ?? 0)
            : (vf[kOff - 1] ?? 0) + 1;
        let y = x - k;
        const startX = x;
        const startY = y;
        while (x < N && y < M && aKeys[aStart + x] === bKeys[bStart + y]) {
          x++;
          y++;
        }
        vf[kOff] = x;

        if (odd && k >= delta - (d - 1) && k <= delta + (d - 1)) {
          const revK = delta - k;
          const bx = vb[revK + offset] ?? -1;
          if (bx >= 0 && x + bx >= N) {
            return {
              x: aStart + startX,
              y: bStart + startY,
              u: aStart + x,
              v: bStart + y,
            };
          }
        }
      }

      // Backward pass
      for (let k = -d; k <= d; k += 2) {
        const kOff = k + offset;
        let x =
          k === -d || (k !== d && (vb[kOff - 1] ?? 0) < (vb[kOff + 1] ?? 0))
            ? (vb[kOff + 1] ?? 0)
            : (vb[kOff - 1] ?? 0) + 1;
        let y = x - k;
        const startX = x;
        const startY = y;
        while (x < N && y < M && aKeys[aEnd - 1 - x] === bKeys[bEnd - 1 - y]) {
          x++;
          y++;
        }
        vb[kOff] = x;

        if (!odd && k >= delta - d && k <= delta + d) {
          const fwdK = delta - k;
          const fx = vf[fwdK + offset] ?? -1;
          if (fx >= 0 && fx + x >= N) {
            return {
              x: aEnd - x,
              y: bEnd - y,
              u: aEnd - startX,
              v: bEnd - startY,
            };
          }
        }
      }
    }
    return null;
  }

  // Iterative work stack preserving left-to-right order (push right subproblem then left)
  const stack: Range[] = [{ aStart: 0, aEnd: aKeys.length, bStart: 0, bEnd: bKeys.length }];
  while (stack.length > 0) {
    const cur = stack.pop();
    if (!cur) break;
    let { aStart, aEnd, bStart, bEnd } = cur;

    // Trim common prefix & suffix in O(N)
    while (aStart < aEnd && bStart < bEnd && aKeys[aStart] === bKeys[bStart]) {
      result.push({
        kind: 'equal',
        aFrom: aStart,
        aTo: aStart + 1,
        bFrom: bStart,
        bTo: bStart + 1,
      });
      aStart++;
      bStart++;
    }
    const suffixStartA = aEnd;
    let tailLen = 0;
    while (
      aStart < aEnd - tailLen &&
      bStart < bEnd - tailLen &&
      aKeys[aEnd - 1 - tailLen] === bKeys[bEnd - 1 - tailLen]
    ) {
      tailLen++;
    }
    aEnd -= tailLen;
    bEnd -= tailLen;

    const pushTail = () => {
      if (tailLen > 0) {
        stack.push({
          aStart: suffixStartA - tailLen,
          aEnd: suffixStartA,
          bStart: bEnd,
          bEnd: bEnd + tailLen,
        });
      }
    };

    if (aStart === aEnd && bStart === bEnd) {
      pushTail();
      continue;
    }
    if (aStart === aEnd) {
      result.push({ kind: 'insert', aFrom: aStart, aTo: aStart, bFrom: bStart, bTo: bEnd });
      pushTail();
      continue;
    }
    if (bStart === bEnd) {
      result.push({ kind: 'delete', aFrom: aStart, aTo: aEnd, bFrom: bStart, bTo: bStart });
      pushTail();
      continue;
    }

    const snake = findMiddleSnake(aStart, aEnd, bStart, bEnd);
    if (!snake) {
      return { ok: false };
    }

    pushTail();
    // Push in reverse order onto LIFO stack: suffix -> middle snake -> prefix
    stack.push({ aStart: snake.u, aEnd, bStart: snake.v, bEnd });
    if (snake.u > snake.x || snake.v > snake.y) {
      stack.push({ aStart: snake.x, aEnd: snake.u, bStart: snake.y, bEnd: snake.v });
    }
    stack.push({ aStart, aEnd: snake.x, bStart, bEnd: snake.y });
  }

  return { ok: true, edits: result };
}
