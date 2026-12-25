import { defaultOutput, outputName } from '../../engines/image-output';
import { gridPieces, MAX_PIECES } from '../../engines/image-split';
import { ImageListWorkspace, type ImageListConfig } from './ImageListWorkspace';
import {
  canWriteWebp,
  drawImage,
  encodeCanvas,
  freeCanvas,
  ImageProblem,
  makeCanvas,
} from './imageCanvas';

export function ImageSplitter({ name }: { name: string }) {
  const config: ImageListConfig = {
    toolName: name,
    toolId: 'split-image',
    icon: 'grid_on',
    maxBytes: 50_000_000,
    maxFiles: 1,
    minFiles: 1,
    zipName: 'pieces',
    options: () => [
      { type: 'number', id: 'columns', label: 'Columns', default: 3, min: 1, max: 20 },
      { type: 'number', id: 'rows', label: 'Rows', default: 1, min: 1, max: 20 },
      {
        type: 'select',
        id: 'format',
        label: 'Save as',
        default: 'auto',
        choices: [
          { value: 'auto', label: 'Automatic' },
          { value: 'png', label: 'PNG' },
          { value: 'jpeg', label: 'JPEG' },
        ],
      },
    ],
    make: async ([source], values, signal) => {
      if (!source) throw new ImageProblem('Choose an image first.');
      const { image } = source;
      const [width, height] = [image.naturalWidth, image.naturalHeight];
      const pieces = gridPieces(width, height, Number(values['columns']), Number(values['rows']));
      if (pieces.length < 2 || pieces.length > MAX_PIECES)
        throw new ImageProblem(`Choose between 2 and ${MAX_PIECES} pieces.`);
      const isPhoto = /\.(jpe?g)$/i.test(source.name);
      const format =
        values['format'] === 'auto'
          ? isPhoto
            ? 'jpeg'
            : defaultOutput('png', canWriteWebp())
          : (values['format'] as 'png' | 'jpeg');
      const files = [];
      for (const piece of pieces) {
        signal.throwIfAborted();
        const canvas = drawImage(image, {
          width: piece.width,
          height: piece.height,
          crop: piece,
          fill: format === 'jpeg' ? '#ffffff' : null,
        });
        const file = await encodeCanvas(canvas, format, 0.93).finally(() => freeCanvas(canvas));
        files.push({
          file,
          name: outputName(source.name, format, `-${piece.row}-${piece.column}`),
        });
      }
      // The picture with the cuts drawn on it.
      const scale = Math.min(1, 1200 / Math.max(width, height));
      const [w, h] = [Math.round(width * scale) || 1, Math.round(height * scale) || 1];
      const { canvas, context } = makeCanvas(w, h);
      context.drawImage(image, 0, 0, w, h);
      context.lineWidth = Math.max(2, Math.round(Math.max(w, h) / 300));
      for (const piece of pieces) {
        for (const [color, inset] of [
          ['#ffffff', 0],
          ['#1d4ed8', context.lineWidth],
        ] as const) {
          context.strokeStyle = color;
          context.strokeRect(
            piece.x * scale + inset,
            piece.y * scale + inset,
            piece.width * scale - 2 * inset,
            piece.height * scale - 2 * inset,
          );
        }
      }
      const preview = await encodeCanvas(canvas, 'png', 1).finally(() => freeCanvas(canvas));
      const [first] = pieces;
      return {
        files,
        preview,
        notes: [`${files.length} pieces of about ${first?.width} × ${first?.height} px.`],
      };
    },
  };
  return <ImageListWorkspace config={config} />;
}
