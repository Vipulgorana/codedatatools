import { CORNERS, FLIPS, type Flip, planRotation } from '../../engines/image-rotate';
import { ImageBatchWorkspace, type ImageBatchConfig } from './ImageBatchWorkspace';
import { ImageProblem, makeCanvas } from './imageCanvas';
import { finishImage, outputOf, saveAs } from './imageSaving';

const choices = (list: Readonly<Record<string, string>>) =>
  Object.entries(list).map(([value, label]) => ({ value, label }));

export function ImageRotator({ name }: { name: string }) {
  const config: ImageBatchConfig = {
    toolName: name,
    toolId: 'rotate-image',
    icon: 'rotate_right',
    maxBytes: 50_000_000,
    zipName: 'rotated-images',
    options: (values) => [
      {
        type: 'select',
        id: 'turn',
        label: 'Turn',
        default: '90',
        choices: [
          { value: '90', label: 'Right (90°)' },
          { value: '270', label: 'Left (90°)' },
          { value: '180', label: 'Upside down (180°)' },
          { value: '0', label: 'Not at all' },
          { value: 'other', label: 'Another angle' },
        ],
      },
      ...(values['turn'] === 'other'
        ? [
            {
              type: 'number' as const,
              id: 'angle',
              label: 'Degrees',
              hint: 'To the right. A minus turns to the left. 1 or 2 are enough for a crooked horizon.',
              default: 2,
              min: -180,
              max: 180,
            },
            {
              type: 'select' as const,
              id: 'corners',
              label: 'Corners',
              hint: 'Cut off makes the image a little smaller, without empty corners.',
              default: 'cut',
              choices: choices(CORNERS),
            },
          ]
        : []),
      { type: 'select', id: 'flip', label: 'Mirror', default: 'none', choices: choices(FLIPS) },
      saveAs(),
    ],
    process: async ({ name: file, info, image, values }) => {
      const isOther = values['turn'] === 'other';
      const degrees = Number(isOther ? values['angle'] : values['turn']);
      const corners = isOther ? String(values['corners']) : 'cut';
      const plan = planRotation(image.naturalWidth, image.naturalHeight, {
        degrees,
        flip: values['flip'] as Flip,
        isCut: corners === 'cut',
      });
      if (!plan) throw new ImageProblem('The turned image would be too large for a browser.');
      const format = outputOf(info, String(values['format']), corners === 'transparent');
      const { canvas, context } = makeCanvas(plan.width, plan.height);
      const fill = corners.startsWith('#') ? corners : format === 'jpeg' ? '#ffffff' : null;
      if (fill) {
        context.fillStyle = fill;
        context.fillRect(0, 0, plan.width, plan.height);
      }
      context.setTransform(...plan.matrix);
      context.drawImage(image, 0, 0);
      const notes =
        corners === 'transparent' && values['format'] === 'jpeg'
          ? ['Saved as PNG, because JPEG has no transparency.']
          : [];
      return finishImage(canvas, format, { name: file, info }, '-rotated', notes);
    },
  };
  return <ImageBatchWorkspace config={config} />;
}
