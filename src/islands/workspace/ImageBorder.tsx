import { BORDER_COLORS, hexColor, planBorder } from '../../engines/image-border';
import { ImageBatchWorkspace, type ImageBatchConfig } from './ImageBatchWorkspace';
import { drawImage, ImageProblem, makeCanvas, freeCanvas } from './imageCanvas';
import { finishImage, outputOf, saveAs } from './imageSaving';

export function ImageBorder({ name }: { name: string }) {
  const config: ImageBatchConfig = {
    toolName: name,
    toolId: 'add-border-to-image',
    icon: 'fit_screen',
    maxBytes: 50_000_000,
    zipName: 'bordered-images',
    options: (values) => [
      {
        type: 'number',
        id: 'width',
        label: 'Width (%)',
        hint: 'Compared with the shorter side of the image.',
        default: 5,
        min: 1,
        max: 50,
      },
      {
        type: 'select',
        id: 'color',
        label: 'Color',
        default: '#ffffff',
        choices: Object.entries(BORDER_COLORS).map(([value, label]) => ({ value, label })),
      },
      ...(values['color'] === 'custom'
        ? [
            {
              type: 'text' as const,
              id: 'hex',
              label: 'Color code',
              default: '#f59e0b',
              placeholder: '#1e40af',
            },
          ]
        : []),
      {
        type: 'select',
        id: 'style',
        label: 'Style',
        default: 'even',
        choices: [
          { value: 'even', label: 'Same on all sides' },
          { value: 'card', label: 'Photo card, wide at the bottom' },
        ],
      },
      saveAs(),
    ],
    process: async ({ name: file, info, image, values }) => {
      const color = hexColor(
        String(values['color'] === 'custom' ? values['hex'] : values['color']),
      );
      if (!color) throw new ImageProblem('Write the color as a hex code, for example #1e40af.');
      const [width, height] = [image.naturalWidth, image.naturalHeight];
      const plan = planBorder(width, height, Number(values['width']), values['style'] === 'card');
      const format = outputOf(info, String(values['format']));
      const inside = drawImage(image, {
        width,
        height,
        fill: format === 'jpeg' ? '#ffffff' : null,
      });
      const { canvas, context } = makeCanvas(plan.width, plan.height);
      context.fillStyle = color;
      context.fillRect(0, 0, plan.width, plan.height);
      // Transparent parts of the picture stay transparent inside the frame.
      context.clearRect(plan.border, plan.border, width, height);
      context.drawImage(inside, plan.border, plan.border);
      freeCanvas(inside);
      return finishImage(canvas, format, { name: file, info }, '-border');
    },
  };
  return <ImageBatchWorkspace config={config} />;
}
