import { encodeGif, type Frame, hundredths } from '../../engines/gif-encode';
import type { GifRequest } from '../../engines/gif-encode/worker';
import { ImageListWorkspace, type ImageListConfig } from './ImageListWorkspace';
import { freeCanvas, ImageProblem, makeCanvas } from './imageCanvas';

/** More pixels than this, over all frames, would take most phones too long. */
const MAX_PIXELS = 40_000_000;

function inWorker(request: GifRequest, signal: AbortSignal): Promise<Uint8Array<ArrayBuffer>> {
  if (typeof Worker === 'undefined')
    return Promise.resolve(encodeGif(request.frames, request.options));
  const worker = new Worker(new URL('../../engines/gif-encode/worker.ts', import.meta.url), {
    type: 'module',
  });
  return new Promise((resolve, reject) => {
    const fail = () => {
      worker.terminate();
      reject(new ImageProblem('The GIF could not be made. Try fewer or smaller images.'));
    };
    if (signal.aborted) return fail();
    signal.addEventListener('abort', fail, { once: true });
    worker.onerror = fail;
    worker.onmessage = (event: MessageEvent<{ bytes?: Uint8Array<ArrayBuffer> }>) => {
      if (!event.data.bytes) return fail();
      worker.terminate();
      resolve(event.data.bytes);
    };
    worker.postMessage(
      request,
      request.frames.map((f) => f.data.buffer as ArrayBuffer),
    );
  });
}

export function GifMaker({ name }: { name: string }) {
  const config: ImageListConfig = {
    toolName: name,
    toolId: 'gif-maker',
    icon: 'gif_box',
    maxBytes: 50_000_000,
    maxFiles: 100,
    minFiles: 2,
    zipName: 'animation',
    options: () => [
      {
        type: 'number',
        id: 'delay',
        label: 'Time per image (ms)',
        hint: '1000 is one second.',
        default: 500,
        min: 20,
        max: 60000,
      },
      {
        type: 'number',
        id: 'width',
        label: 'Width (px)',
        hint: 'The height follows the first image. 0 keeps its width.',
        default: 480,
        min: 0,
        max: 2000,
      },
      {
        type: 'select',
        id: 'repeat',
        label: 'Play',
        default: '0',
        choices: [
          { value: '0', label: 'Again and again' },
          { value: '1', label: 'Twice' },
          { value: 'once', label: 'Once' },
        ],
      },
      {
        type: 'select',
        id: 'fit',
        label: 'Other shapes',
        hint: 'For images with another shape than the first.',
        default: 'fit',
        choices: [
          { value: 'fit', label: 'Show all' },
          { value: 'fill', label: 'Fill frame' },
        ],
      },
    ],
    make: async (images, values, signal) => {
      const first = images[0]?.image;
      if (!first) throw new ImageProblem('Add at least two images.');
      const wanted = Math.round(Number(values['width'])) || first.naturalWidth;
      const width = Math.max(1, Math.min(wanted, 2000));
      const height = Math.max(1, Math.round((first.naturalHeight * width) / first.naturalWidth));
      if (width * height * images.length > MAX_PIXELS || height > 4000)
        throw new ImageProblem(
          'This GIF would be too large. Set a smaller Width or use fewer images.',
        );
      const { canvas, context } = makeCanvas(width, height);
      const frames: Frame[] = images.map(({ image }) => {
        context.clearRect(0, 0, width, height);
        const pick = values['fit'] === 'fill' ? Math.max : Math.min;
        const scale = pick(width / image.naturalWidth, height / image.naturalHeight);
        const [w, h] = [image.naturalWidth * scale, image.naturalHeight * scale];
        context.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
        return { data: context.getImageData(0, 0, width, height).data };
      });
      freeCanvas(canvas);
      const delay = Number(values['delay']);
      // In the file, 0 means without end; without the note, a GIF plays once.
      const repeat = values['repeat'] === 'once' ? -1 : Number(values['repeat']);
      const bytes = await inWorker({ frames, options: { width, height, delay, repeat } }, signal);
      const file = new Blob([bytes], { type: 'image/gif' });
      const seconds = (hundredths(delay) * images.length) / 100;
      return {
        files: [{ file, name: 'animation.gif' }],
        preview: file,
        notes: [`${images.length} frames of ${width} × ${height} px, ${seconds} s per round.`],
      };
    },
  };
  return <ImageListWorkspace config={config} />;
}
