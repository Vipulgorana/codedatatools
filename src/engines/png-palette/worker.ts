import { deflate } from '../../workspace/deflate';
import { encodePalettePng, quantize } from './index';

export interface PaletteRequest {
  data: Uint8ClampedArray;
  width: number;
  height: number;
  colors: number;
}

self.onmessage = (event: MessageEvent<PaletteRequest>) => {
  const { data, width, height, colors } = event.data;
  encodePalettePng(width, height, quantize(data, width, colors), deflate).then(
    (bytes) => self.postMessage({ bytes }),
    (error: unknown) => self.postMessage({ error: String(error) }),
  );
};
