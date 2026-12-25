import { encodeGif, type Frame, type GifOptions } from './index';

export interface GifRequest {
  frames: Frame[];
  options: GifOptions;
}

self.onmessage = (event: MessageEvent<GifRequest>) => {
  try {
    const bytes = encodeGif(event.data.frames, event.data.options);
    self.postMessage({ bytes }, { transfer: [bytes.buffer] });
  } catch (error) {
    self.postMessage({ error: String(error) });
  }
};
