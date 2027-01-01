/** PDF files in the browser: PDF.js draws pages, a worker of our own changes files (ADR-079). */
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { PDF_PROBLEMS, type PdfProblemCode } from '../../engines/pdf-shared/problems';
import type { PdfFile, PdfTask, PdfTaskResult } from '../../engines/pdf-tasks';
import type { PdfTaskMessage } from '../../engines/pdf-tasks/worker';
import { drawImage, encodeCanvas, freeCanvas, ImageProblem, sampleImage } from './imageCanvas';
import { loadRasterImage } from './ImagePreview';

/** Set by integrations/pdfjs-files.mjs. */
declare const __PDFJS_BASE__: string;

export const PDF_ACCEPT = 'application/pdf,.pdf';

/** A problem that the visitor can read. */
export class PdfError extends Error {
  constructor(
    message: string,
    readonly code: PdfProblemCode | 'PDF_TASK' = 'PDF_TASK',
  ) {
    super(message);
  }
}
const problem = (code: PdfProblemCode) => new PdfError(PDF_PROBLEMS[code], code);

export const pdfMessage = (error: unknown) =>
  error instanceof PdfError || error instanceof ImageProblem
    ? error.message
    : PDF_PROBLEMS.PDF_DAMAGED;

let library: Promise<typeof import('pdfjs-dist')> | undefined;
function pdfjs() {
  library ??= import('pdfjs-dist/legacy/build/pdf.mjs').then((module) => {
    module.GlobalWorkerOptions.workerSrc = workerUrl;
    return module;
  });
  return library;
}

/** Opens a file for looking at it. Scripts and forms in it are never run. */
export async function viewPdf({ bytes, password }: PdfFile): Promise<PDFDocumentProxy> {
  if (!new TextDecoder('latin1').decode(bytes.subarray(0, 1024)).includes('%PDF-'))
    throw problem('PDF_NOT_A_PDF');
  const { getDocument } = await pdfjs();
  const base = new URL(__PDFJS_BASE__, window.location.href).href;
  const task = getDocument({
    data: bytes.slice(), // the worker takes this copy
    ...(password ? { password } : {}),
    cMapUrl: `${base}cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `${base}standard_fonts/`,
    wasmUrl: `${base}wasm/`,
    useWasm: false,
    enableXfa: false,
    disableWorkerRendering: true,
    verbosity: 0,
  });
  try {
    return await task.promise;
  } catch (error) {
    void task.destroy();
    if ((error as Error).name === 'PasswordException')
      throw problem(password ? 'PDF_PASSWORD_WRONG' : 'PDF_PASSWORD_NEEDED');
    throw problem('PDF_DAMAGED');
  }
}

export const closeView = (view: PDFDocumentProxy | undefined) => void view?.loadingTask.destroy();

/** Draws one page, counted from 1. `scale` 1 is 72 pixels per inch. */
export async function drawPage(
  view: PDFDocumentProxy,
  number: number,
  size: { scale: number } | { side: number },
  signal?: AbortSignal,
): Promise<HTMLCanvasElement> {
  const page = await view.getPage(number);
  const natural = page.getViewport({ scale: 1 });
  const scale = 'scale' in size ? size.scale : size.side / Math.max(natural.width, natural.height);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));
  const task = page.render({ canvas, viewport, background: '#ffffff' });
  const stop = () => task.cancel();
  signal?.addEventListener('abort', stop, { once: true });
  try {
    if (signal?.aborted) stop();
    await task.promise;
    return canvas;
  } finally {
    signal?.removeEventListener('abort', stop);
    page.cleanup();
  }
}

/** One task in a worker of its own, which ends with the task. */
export function runPdf(
  task: PdfTask,
  signal: AbortSignal,
  onProgress: (done: number, total: number) => void = () => undefined,
): Promise<PdfTaskResult> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('../../engines/pdf-tasks/worker.ts', import.meta.url), {
      type: 'module',
    });
    const end = (act: () => void) => {
      worker.terminate();
      signal.removeEventListener('abort', stop);
      act();
    };
    const stop = () => end(() => reject(new PdfError('Stopped')));
    const crash = () =>
      end(() =>
        reject(
          new PdfError('This PDF could not be processed. It may need more memory than there is.'),
        ),
      );
    if (signal.aborted) return stop();
    signal.addEventListener('abort', stop, { once: true });
    worker.onerror = crash;
    worker.onmessageerror = crash;
    worker.onmessage = ({ data }: MessageEvent<PdfTaskMessage>) => {
      if (data.type === 'progress') onProgress(data.done, data.total);
      else if (data.type === 'result') end(() => resolve(data.result));
      else end(() => reject(new PdfError(data.message, data.code as PdfProblemCode)));
    };
    worker.postMessage(task);
  });
}

export const pdfBlob = (bytes: Uint8Array<ArrayBuffer>) =>
  new Blob([bytes], { type: 'application/pdf' });

/** Five short pages, the first with a picture. */
export async function samplePdf({
  password,
  form,
}: { password?: string | undefined; form?: boolean | undefined } = {}): Promise<File> {
  const image = await loadRasterImage(await sampleImage('harbour'));
  const canvas = drawImage(image, { width: 1600, height: 1000, fill: '#ffffff' });
  const photo = await encodeCanvas(canvas, 'jpeg', 0.92);
  freeCanvas(canvas);
  const { files } = await runPdf(
    { task: 'sample', photo: new Uint8Array(await photo.arrayBuffer()), password, form: !!form },
    new AbortController().signal,
  );
  return new File(files, 'trip-report.pdf', { type: 'application/pdf' });
}

export const SIGNATURE_NOTE =
  'The digital signature in this file is no longer valid in the new one.';

/** The images that a page paints, decoded by PDF.js, in their own size. */
export async function* paintedImages(page: PDFPageProxy): AsyncGenerator<HTMLCanvasElement> {
  const { OPS } = await pdfjs();
  const { fnArray, argsArray } = await page.getOperatorList();
  const seen = new Set<string>();
  for (const [i, operation] of fnArray.entries()) {
    if (operation !== OPS.paintImageXObject) continue;
    const id = String((argsArray[i] as unknown[])[0]);
    if (seen.has(id)) continue;
    seen.add(id);
    const store = id.startsWith('g_') ? page.commonObjs : page.objs;
    const image = await new Promise<PaintedImage | null>((resolve) => {
      store.get(id, (value: unknown) => resolve(value as PaintedImage | null));
    });
    const canvas = image && toCanvas(image);
    if (canvas) yield canvas;
  }
}
interface PaintedImage {
  width: number;
  height: number;
  bitmap?: ImageBitmap;
  data?: Uint8Array | Uint8ClampedArray;
}
function toCanvas({ width, height, bitmap, data }: PaintedImage): HTMLCanvasElement | null {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return null;
  if (bitmap) {
    context.drawImage(bitmap, 0, 0);
    return canvas;
  }
  if (!data) return null;
  const pixels = context.createImageData(width, height);
  const size = width * height;
  if (data.length === size * 4) pixels.data.set(data);
  else if (data.length === size * 3)
    for (let p = 0; p < size; p++) {
      pixels.data.set(data.subarray(p * 3, p * 3 + 3), p * 4);
      pixels.data[p * 4 + 3] = 255;
    }
  else {
    // One bit for each pixel, 1 is white, and every row starts with a new byte.
    const row = Math.ceil(width / 8);
    if (data.length < row * height) return null;
    for (let p = 0; p < size; p++) {
      const [x, y] = [p % width, Math.floor(p / width)];
      const isWhite = ((data[y * row + (x >> 3)] as number) >> (7 - (x & 7))) & 1;
      pixels.data.fill(isWhite ? 255 : 0, p * 4, p * 4 + 3);
      pixels.data[p * 4 + 3] = 255;
    }
  }
  context.putImageData(pixels, 0, 0);
  return canvas;
}
