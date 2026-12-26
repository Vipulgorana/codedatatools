import { hexColor } from '../../engines/image-border';
import { cornerColor, KEY_COLORS, removeColor, rgb } from '../../engines/image-key';
import { ImageBatchWorkspace, type ImageBatchConfig } from './ImageBatchWorkspace';
import {
  canWriteWebp,
  drawImage,
  encodeCanvas,
  freeCanvas,
  ImageProblem,
  makeCanvas,
} from './imageCanvas';
import { finishImage } from './imageSaving';

/** A shape on a plain background, which is what the tool is made for. */
async function sample(): Promise<File> {
  const { canvas, context } = makeCanvas(1200, 900);
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, 1200, 900);
  context.fillStyle = '#0f766e';
  context.beginPath();
  context.arc(600, 450, 320, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#ffffff';
  context.fillRect(520, 370, 160, 160);
  const blob = await encodeCanvas(canvas, 'png', 1);
  freeCanvas(canvas);
  return new File([blob], 'sample.png', { type: 'image/png' });
}

export function TransparentBackground({ name }: { name: string }) {
  const config: ImageBatchConfig = {
    toolName: name,
    toolId: 'make-background-transparent',
    icon: 'ink_eraser',
    maxBytes: 50_000_000,
    zipName: 'transparent-images',
    sample,
    options: (values) => [
      {
        type: 'select',
        id: 'color',
        label: 'Color to remove',
        default: 'corner',
        choices: Object.entries(KEY_COLORS).map(([value, label]) => ({ value, label })),
      },
      ...(values['color'] === 'custom'
        ? [
            {
              type: 'text' as const,
              id: 'hex',
              label: 'Color code',
              default: '#f3f4f6',
              placeholder: '#f3f4f6',
            },
          ]
        : []),
      {
        type: 'number',
        id: 'tolerance',
        label: 'Similar shades (%)',
        hint: 'Raise it when a rim of the background stays. Lower it when parts of the subject vanish.',
        default: 12,
        min: 0,
        max: 100,
      },
      {
        type: 'checkbox',
        id: 'everywhere',
        label: 'Also inside the subject',
        hint: 'Removes the color in enclosed areas too, such as the holes of letters.',
        default: false,
      },
      ...(canWriteWebp()
        ? [
            {
              type: 'select' as const,
              id: 'format',
              label: 'Save as',
              default: 'png',
              choices: [
                { value: 'png', label: 'PNG' },
                { value: 'webp', label: 'WebP' },
              ],
            },
          ]
        : []),
    ],
    process: async ({ name: file, info, image, values }) => {
      const chosen = String(values['color']);
      const hex =
        chosen === 'corner' ? null : hexColor(chosen === 'custom' ? String(values['hex']) : chosen);
      if (chosen !== 'corner' && !hex)
        throw new ImageProblem('Write the color as a hex code, for example #00ff00.');
      const [width, height] = [image.naturalWidth, image.naturalHeight];
      const canvas = drawImage(image, { width, height });
      const context = canvas.getContext('2d');
      if (!context) throw new ImageProblem('This browser cannot draw an image this large.');
      const pixels = context.getImageData(0, 0, width, height);
      const removed = removeColor(pixels.data, width, height, {
        color: hex ? rgb(hex) : cornerColor(pixels.data, width, height),
        tolerance: Number(values['tolerance']),
        everywhere: values['everywhere'] === true,
      });
      if (removed === 0)
        throw new ImageProblem(
          'No part of the image has this color. Choose another color or allow more shades.',
        );
      context.putImageData(pixels, 0, 0);
      const format = values['format'] === 'webp' ? 'webp' : 'png';
      return finishImage(canvas, format, { name: file, info }, '-transparent');
    },
  };
  return <ImageBatchWorkspace config={config} />;
}
