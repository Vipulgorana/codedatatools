/** Drawing and writing images with the browser's own canvas (ADR-062). Nothing leaves the page. */
import type { PdfImage } from '../../engines/pdf-images';
import { canvasBlob } from '../../lib/canvas-blob';
import type { RowsRequest } from '../../engines/pdf-images/worker';
import type { PaletteRequest } from '../../engines/png-palette/worker';
import {
  describeImage,
  detectImage,
  previewVerdict,
  type ImageInfo,
} from '../../engines/image-shared';
import { OUTPUTS, type OutputFormat } from '../../engines/image-output';

/** A problem that the visitor can read. */
export class ImageProblem extends Error {}

export const IMAGE_ACCEPT =
  'image/png,image/jpeg,image/webp,image/gif,image/avif,image/bmp,image/x-icon,.ico';

const TOO_LARGE_TO_DRAW =
  'This browser cannot draw an image this large. Choose a smaller size, or try a computer.';

export interface ReadImage {
  /** The file with the type that its bytes show. */
  file: Blob;
  info: ImageInfo;
}

export async function readImage(source: Blob, maxBytes: number): Promise<ReadImage> {
  if (source.size > maxBytes)
    throw new ImageProblem(`The file is larger than ${maxBytes / 1e6} MB.`);
  const bytes = new Uint8Array(await source.arrayBuffer());
  const info = detectImage(bytes);
  if (!info) {
    const heic = /^ftyp(?:hei|hev|mif1|msf1)/.test(String.fromCharCode(...bytes.subarray(4, 12)));
    throw new ImageProblem(
      heic
        ? 'HEIC photos are not supported. On the iPhone, choose Settings, Camera, Formats, Most Compatible, or export the photo as JPEG.'
        : 'This is not a PNG, JPEG, WebP, GIF, AVIF, BMP or ICO image.',
    );
  }
  if (info.format === 'svg')
    throw new ImageProblem('SVG files are drawings without a fixed size. Use SVG to PNG for them.');
  const verdict = previewVerdict(info);
  if (verdict === 'too-large')
    throw new ImageProblem(`${describeImage(info)}: the limit is 50 million pixels.`);
  if (verdict === 'unknown-size')
    throw new ImageProblem('The image size could not be read. The file may be damaged or cut off.');
  return { file: source.slice(0, source.size, info.mime), info };
}

let webp: boolean | undefined;
/** Safari reads WebP but cannot write it: it returns a PNG instead. */
export function canWriteWebp(): boolean {
  if (webp === undefined) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    webp = canvas.toDataURL('image/webp').startsWith('data:image/webp');
  }
  return webp;
}

/** Safari keeps the memory of a canvas until its size is zero. */
export function freeCanvas(canvas: HTMLCanvasElement): void {
  canvas.width = canvas.height = 0;
}

export function makeCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new ImageProblem(TOO_LARGE_TO_DRAW);
  context.imageSmoothingQuality = 'high';
  return { canvas, context };
}

/** Above its limit a browser gives a canvas that stays empty and reports no error. */
function checkCanvas(context: CanvasRenderingContext2D, width: number, height: number): void {
  context.fillRect(width - 1, height - 1, 1, 1);
  if (context.getImageData(width - 1, height - 1, 1, 1).data[3] !== 255)
    throw new ImageProblem(TOO_LARGE_TO_DRAW);
  context.clearRect(width - 1, height - 1, 1, 1);
}

export interface DrawPlan {
  width: number;
  height: number;
  crop?: { x: number; y: number; width: number; height: number };
  /** Behind transparent parts; null keeps them transparent. */
  fill?: string | null;
}

/** Draws at the new size. Halves large images step by step, because one big step skips pixels. */
export function drawImage(
  image: HTMLImageElement | HTMLCanvasElement,
  { width, height, crop, fill }: DrawPlan,
): HTMLCanvasElement {
  const natural =
    image instanceof HTMLImageElement
      ? { width: image.naturalWidth, height: image.naturalHeight }
      : { width: image.width, height: image.height };
  let source: CanvasImageSource = image;
  let part = crop ?? { x: 0, y: 0, ...natural };
  let step: HTMLCanvasElement | null = null;
  while (part.width >= width * 2 || part.height >= height * 2) {
    const next = {
      width: part.width >= width * 2 ? Math.ceil(part.width / 2) : Math.ceil(part.width),
      height: part.height >= height * 2 ? Math.ceil(part.height / 2) : Math.ceil(part.height),
    };
    const { canvas, context } = makeCanvas(next.width, next.height);
    checkCanvas(context, next.width, next.height);
    context.drawImage(
      source,
      part.x,
      part.y,
      part.width,
      part.height,
      0,
      0,
      next.width,
      next.height,
    );
    if (step) freeCanvas(step);
    step = canvas;
    source = canvas;
    part = { x: 0, y: 0, ...next };
  }
  const { canvas, context } = makeCanvas(width, height);
  checkCanvas(context, width, height);
  if (fill) {
    context.fillStyle = fill;
    context.fillRect(0, 0, width, height);
  }
  context.drawImage(source, part.x, part.y, part.width, part.height, 0, 0, width, height);
  if (step) freeCanvas(step);
  return canvas;
}

export async function encodeCanvas(
  canvas: HTMLCanvasElement,
  format: OutputFormat,
  quality: number,
): Promise<Blob> {
  const { mime, label } = OUTPUTS[format];
  const blob = await canvasBlob(canvas, mime, quality);
  if (!blob) throw new ImageProblem(TOO_LARGE_TO_DRAW);
  if (blob.type !== mime) throw new ImageProblem(`This browser cannot write ${label} files.`);
  return blob;
}

/** One task in a worker of its own, which ends with the task. Workers answer `bytes` or `error`. */
function inWorker<Request extends { data: Uint8ClampedArray }>(
  worker: Worker,
  request: Request,
  signal: AbortSignal,
): Promise<Uint8Array<ArrayBuffer>> {
  return new Promise((resolve, reject) => {
    const fail = () => {
      worker.terminate();
      reject(new ImageProblem('The image could not be made. Reload the page and try again.'));
    };
    if (signal.aborted) return fail();
    signal.addEventListener('abort', fail, { once: true });
    worker.onerror = fail;
    worker.onmessage = (event: MessageEvent<{ bytes?: Uint8Array<ArrayBuffer> }>) => {
      if (!event.data.bytes) return fail();
      signal.removeEventListener('abort', fail);
      worker.terminate();
      resolve(event.data.bytes);
    };
    worker.postMessage(request, [request.data.buffer]);
  });
}

function readPixels(canvas: HTMLCanvasElement): Uint8ClampedArray {
  const context = canvas.getContext('2d');
  if (!context) throw new ImageProblem(TOO_LARGE_TO_DRAW);
  return context.getImageData(0, 0, canvas.width, canvas.height).data;
}

/** A PNG with at most `colors` colors. */
export async function encodePalette(
  canvas: HTMLCanvasElement,
  colors: number,
  signal: AbortSignal,
): Promise<Blob> {
  const { width, height } = canvas;
  const request: PaletteRequest = { data: readPixels(canvas), width, height, colors };
  const worker = new Worker(new URL('../../engines/png-palette/worker.ts', import.meta.url), {
    type: 'module',
  });
  return new Blob([await inWorker(worker, request, signal)], { type: 'image/png' });
}

/** The pixels without loss, for a PDF. */
export async function encodePdfRows(
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
): Promise<PdfImage> {
  const { width, height } = canvas;
  const request: RowsRequest = { data: readPixels(canvas), width };
  const worker = new Worker(new URL('../../engines/pdf-images/worker.ts', import.meta.url), {
    type: 'module',
  });
  const bytes = await inWorker(worker, request, signal);
  return { width, height, components: 3, coding: 'zlib', bytes };
}

/** Photos that anyone may use for anything (CC0), listed with their makers in docs/SAMPLE_PHOTOS.md. */
const PHOTOS = ['harbour', 'coffee', 'lighthouse'] as const;
type Photo = (typeof PHOTOS)[number];
let nextPhoto = -1;

/** A photo to try a tool with. Tools start with different ones, and each press brings the next. */
export async function sampleImage(wanted?: Photo): Promise<File> {
  if (nextPhoto < 0)
    nextPhoto = [...location.pathname].reduce((sum, c) => sum + c.charCodeAt(0), 0) % PHOTOS.length;
  const name = wanted ?? PHOTOS[nextPhoto++ % PHOTOS.length];
  try {
    const response = await fetch(`/examples/photos/${name}.jpg`);
    const blob = await response.blob();
    if (response.ok && blob.type === 'image/jpeg')
      return new File([blob], `${name}.jpg`, { type: 'image/jpeg' });
  } catch {
    // No connection: the drawn one below needs none.
  }
  return drawnSample();
}

/** A picture with smooth areas, sharp edges and transparent corners. */
async function drawnSample(): Promise<File> {
  const { canvas, context } = makeCanvas(1600, 1000);
  const sky = context.createLinearGradient(0, 0, 0, 1000);
  sky.addColorStop(0, '#1e3a8a');
  sky.addColorStop(0.6, '#f59e0b');
  sky.addColorStop(1, '#fde68a');
  context.fillStyle = sky;
  context.beginPath();
  context.roundRect(0, 0, 1600, 1000, 90);
  context.fill();
  context.save();
  context.clip();
  context.fillStyle = '#fff7ed';
  context.beginPath();
  context.arc(1180, 470, 110, 0, Math.PI * 2);
  context.fill();
  for (const [color, base, height] of [
    ['#475569', 640, 210],
    ['#334155', 760, 160],
    ['#0f172a', 890, 90],
  ] as const) {
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(0, 1000);
    for (let x = 0; x <= 1600; x += 20)
      context.lineTo(x, base - height * Math.abs(Math.sin(x / 260 + base)) - 12 * Math.sin(x / 23));
    context.lineTo(1600, 1000);
    context.fill();
  }
  context.restore();
  const blob = await encodeCanvas(canvas, 'png', 1);
  freeCanvas(canvas);
  return new File([blob], 'sample.png', { type: 'image/png' });
}

export function saveBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
