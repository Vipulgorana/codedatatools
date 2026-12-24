import { encodePalettePng, quantize } from './index';

export interface PaletteRequest {
  data: Uint8ClampedArray;
  width: number;
  height: number;
  colors: number;
}
export type PaletteResponse = { bytes: Uint8Array } | { error: string };

async function deflate(data: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([data as Uint8Array<ArrayBuffer>])
    .stream()
    .pipeThrough(new CompressionStream('deflate'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

self.onmessage = (event: MessageEvent<PaletteRequest>) => {
  const { data, width, height, colors } = event.data;
  encodePalettePng(width, height, quantize(data, width, colors), deflate).then(
    (bytes) => self.postMessage({ bytes } satisfies PaletteResponse),
    (error: unknown) => self.postMessage({ error: String(error) } satisfies PaletteResponse),
  );
};
