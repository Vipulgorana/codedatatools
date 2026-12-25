/**
 * The picture on a canvas as a file, or null when the browser cannot make one.
 * Chrome writes the file in idle time, which it hands out between frames. On a page where nothing
 * moves that took up to 7 seconds, so frames are asked for until the file is there.
 */
export function canvasBlob(
  canvas: HTMLCanvasElement,
  type = 'image/png',
  quality?: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    let isWaiting = true;
    const nextFrame = () => {
      if (isWaiting) requestAnimationFrame(nextFrame);
    };
    nextFrame();
    canvas.toBlob(
      (blob) => {
        isWaiting = false;
        resolve(blob);
      },
      type,
      quality,
    );
  });
}
