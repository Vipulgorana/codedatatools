import { performance } from 'node:perf_hooks';
import { describe, expect, it } from 'vitest';
import { engine as base64Image } from '../../src/engines/base64-image';
import { engine as binaryText } from '../../src/engines/binary-text';
import { engine as hexText } from '../../src/engines/hex-text';
import { engine as imageEncode } from '../../src/engines/image-encode';
import type { EngineResult } from '../../src/workspace/contracts';
import { IMAGES } from '../fixtures/images';

const ctx = { progress: () => undefined };
const KIB = 1024;

function medianMs(fn: () => EngineResult, runs = 5): number {
  const times = Array.from({ length: runs }, () => {
    const start = performance.now();
    const { ok } = fn();
    const time = performance.now() - start;
    expect(ok).toBe(true);
    return time;
  }).sort((a, b) => a - b);
  return Number((times[Math.floor(runs / 2)] ?? 0).toFixed(1));
}

describe('Prompt 26 second batch: engine benchmarks', () => {
  it('measures the four engines at the inline and hard limits', () => {
    const results: Record<string, number> = {};
    // A real header followed by filler has the size of a large image without storing one.
    const image = (size: number) => {
      const bytes = new Uint8Array(size).fill(0xa7);
      bytes.set(Buffer.from(IMAGES[0]?.base64 ?? '', 'base64'));
      return bytes;
    };
    for (const size of [128 * KIB, 10 * KIB * KIB]) {
      const binaryBytes = image(size);
      results[`image-encode ${size / KIB} KiB`] = medianMs(() =>
        imageEncode('', { binaryBytes }, ctx),
      );
    }
    for (const size of [96 * KIB, 10 * KIB * KIB]) {
      const uri = `data:image/png;base64,${Buffer.from(image(size)).toString('base64')}`;
      results[`base64-image, image of ${size / KIB} KiB`] = medianMs(() =>
        base64Image(uri, undefined, ctx),
      );
    }
    for (const size of [128 * KIB, 10 * KIB * KIB]) {
      const binary = '01100001 '.repeat(size / 9);
      const hex = '61 '.repeat(size / 3);
      results[`binary to text ${size / KIB} KiB`] = medianMs(() =>
        binaryText(binary, undefined, ctx),
      );
      results[`hex to text ${size / KIB} KiB`] = medianMs(() => hexText(hex, undefined, ctx));
    }
    const text = 'a'.repeat(2 * KIB * KIB);
    results['text to binary 2048 KiB'] = medianMs(() => binaryText(text, undefined, ctx));
    results['text to hex 2048 KiB'] = medianMs(() => hexText(text, { direction: 'to-hex' }, ctx));
    console.log(results);
  }, 60_000);
});
