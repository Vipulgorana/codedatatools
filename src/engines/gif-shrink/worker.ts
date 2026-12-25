import { GifProblem, shrinkGif, type ShrinkOptions } from './index';

export interface ShrinkRequest {
  bytes: Uint8Array;
  options: ShrinkOptions;
}

self.onmessage = (event: MessageEvent<ShrinkRequest>) => {
  try {
    const made = shrinkGif(event.data.bytes, event.data.options);
    self.postMessage({ made }, { transfer: [made.bytes.buffer] });
  } catch (error) {
    self.postMessage({ error: error instanceof GifProblem ? error.code : 'FAILED' });
  }
};
