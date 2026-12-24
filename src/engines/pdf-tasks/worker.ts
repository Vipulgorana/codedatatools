import type { EncodeImage } from '../pdf-compress/apply';
import { PdfProblem } from '../pdf-document';
import { runPdfTask, type PdfTask, type PdfTaskResult } from './index';

export type PdfTaskMessage =
  | { type: 'progress'; done: number; total: number }
  | { type: 'result'; result: PdfTaskResult }
  | { type: 'problem'; code: string; message: string };

const post = (message: PdfTaskMessage, transfer: Transferable[] = []) =>
  (self as unknown as { postMessage: (m: unknown, t: Transferable[]) => void }).postMessage(
    message,
    transfer,
  );

const encodeImage: EncodeImage = async (source, { width, height }, quality) => {
  try {
    // The numbers have to stay as they are, because the PDF says what color they stand for.
    let image = await createImageBitmap(
      source.kind === 'jpeg'
        ? new Blob([source.bytes as Uint8Array<ArrayBuffer>], { type: 'image/jpeg' })
        : new ImageData(source.data, source.width, source.height),
      { colorSpaceConversion: 'none' },
    );
    // Halves large images step by step, because one big step skips pixels.
    let canvas: OffscreenCanvas;
    for (;;) {
      const [w, h] = [
        image.width >= width * 2 ? Math.ceil(image.width / 2) : width,
        image.height >= height * 2 ? Math.ceil(image.height / 2) : height,
      ];
      canvas = new OffscreenCanvas(w, h);
      const context = canvas.getContext('2d');
      if (!context) return null;
      context.imageSmoothingQuality = 'high';
      context.drawImage(image, 0, 0, w, h);
      image.close();
      if (w === width && h === height) break;
      image = canvas.transferToImageBitmap();
    }
    const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality });
    return blob.type === 'image/jpeg' ? new Uint8Array(await blob.arrayBuffer()) : null;
  } catch {
    return null; // The image stays as it was.
  }
};

self.onmessage = (event: MessageEvent<PdfTask>) => {
  runPdfTask(event.data, {
    progress: (done, total) => post({ type: 'progress', done, total }),
    encodeImage,
  }).then(
    (result) =>
      post(
        { type: 'result', result },
        result.files.map((file) => file.buffer),
      ),
    (error: unknown) =>
      post({
        type: 'problem',
        code: error instanceof PdfProblem ? error.code : 'PDF_DAMAGED',
        message:
          error instanceof PdfProblem
            ? error.message
            : 'This PDF could not be changed. The file may be damaged.',
      }),
  );
};
