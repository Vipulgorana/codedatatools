import { planShape, type Shape, SHAPES } from '../../engines/image-shape';
import { ImageBatchWorkspace, type ImageBatchConfig } from './ImageBatchWorkspace';
import { canWriteWebp, drawImage, ImageProblem } from './imageCanvas';
import { finishImage } from './imageSaving';

export function ImageShaper({ name }: { name: string }) {
  const config: ImageBatchConfig = {
    toolName: name,
    toolId: 'round-image-corners',
    icon: 'rounded_corner',
    maxBytes: 50_000_000,
    zipName: 'rounded-images',
    options: (values) => [
      {
        type: 'select',
        id: 'shape',
        label: 'Shape',
        default: 'rounded',
        choices: Object.entries(SHAPES).map(([value, label]) => ({ value, label })),
      },
      ...((values['shape'] ?? 'rounded') === 'rounded'
        ? [
            {
              type: 'number' as const,
              id: 'radius',
              label: 'Radius (%)',
              hint: 'Of the shorter side. 50 makes the ends completely round.',
              default: 10,
              min: 1,
              max: 50,
            },
          ]
        : []),
      {
        type: 'select',
        id: 'back',
        label: 'Outside',
        default: 'none',
        choices: [
          { value: 'none', label: 'Transparent' },
          { value: '#ffffff', label: 'White' },
          { value: '#000000', label: 'Black' },
        ],
      },
      ...(canWriteWebp() && (values['back'] ?? 'none') === 'none'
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
      const plan = planShape(
        image.naturalWidth,
        image.naturalHeight,
        values['shape'] as Shape,
        Number(values['radius']),
      );
      const { crop, radiusX, radiusY } = plan;
      const canvas = drawImage(image, { width: crop.width, height: crop.height, crop });
      const context = canvas.getContext('2d');
      if (!context) throw new ImageProblem('This browser cannot draw an image this large.');
      // Keeps only what lies inside the shape. The edge gets smooth, unlike with a clip in Safari.
      context.globalCompositeOperation = 'destination-in';
      context.beginPath();
      context.roundRect(0, 0, crop.width, crop.height, [{ x: radiusX, y: radiusY }]);
      context.fill();
      const back = String(values['back']);
      if (back !== 'none') {
        context.globalCompositeOperation = 'destination-over';
        context.fillStyle = back;
        context.fillRect(0, 0, crop.width, crop.height);
      }
      const suffix = values['shape'] === 'rounded' ? '-rounded' : `-${String(values['shape'])}`;
      const format = back === 'none' && values['format'] === 'webp' ? 'webp' : 'png';
      return finishImage(canvas, format, { name: file, info }, suffix);
    },
  };
  return <ImageBatchWorkspace config={config} />;
}
