import { planCollage, SHAPES, type Shape } from '../../engines/collage';
import { OUTPUTS, type OutputFormat } from '../../engines/image-output';
import { ImageListWorkspace, type ImageListConfig } from './ImageListWorkspace';
import { encodeCanvas, freeCanvas, makeCanvas } from './imageCanvas';

export function CollageMaker({ name }: { name: string }) {
  const config: ImageListConfig = {
    toolName: name,
    toolId: 'collage-maker',
    icon: 'splitscreen',
    maxBytes: 50_000_000,
    maxFiles: 30,
    minFiles: 2,
    zipName: 'collage',
    options: () => [
      {
        type: 'select',
        id: 'shape',
        label: 'Shape',
        default: 'square',
        choices: Object.entries(SHAPES).map(([value, { label }]) => ({ value, label })),
      },
      {
        type: 'select',
        id: 'columns',
        label: 'Columns',
        default: '0',
        choices: ['0', '1', '2', '3', '4', '5'].map((value) => ({
          value,
          label: value === '0' ? 'Automatic' : value,
        })),
      },
      { type: 'number', id: 'gap', label: 'Border (px)', default: 20, min: 0, max: 100 },
      {
        type: 'select',
        id: 'back',
        label: 'Border color',
        default: '#ffffff',
        choices: [
          { value: '#ffffff', label: 'White' },
          { value: '#000000', label: 'Black' },
          { value: '#e2e8f0', label: 'Light gray' },
          { value: '#fbcfe8', label: 'Pink' },
          { value: '#bfdbfe', label: 'Blue' },
        ],
      },
      {
        type: 'select',
        id: 'format',
        label: 'Save as',
        default: 'jpeg',
        choices: [
          { value: 'jpeg', label: 'JPEG' },
          { value: 'png', label: 'PNG' },
        ],
      },
    ],
    make: async (images, values) => {
      const plan = planCollage(images.length, {
        shape: values['shape'] as Shape,
        columns: Number(values['columns']),
        gap: Number(values['gap']),
      });
      const format = values['format'] as OutputFormat;
      const { canvas, context } = makeCanvas(plan.width, plan.height);
      context.fillStyle = String(values['back']);
      context.fillRect(0, 0, plan.width, plan.height);
      plan.cells.forEach((cell, i) => {
        const image = images[i]?.image;
        if (!image) return;
        // The photo covers its cell; what does not fit is cut evenly from both sides.
        const scale = Math.max(cell.width / image.naturalWidth, cell.height / image.naturalHeight);
        const width = cell.width / scale;
        const height = cell.height / scale;
        context.drawImage(
          image,
          (image.naturalWidth - width) / 2,
          (image.naturalHeight - height) / 2,
          width,
          height,
          cell.x,
          cell.y,
          cell.width,
          cell.height,
        );
      });
      const file = await encodeCanvas(canvas, format, 0.93).finally(() => freeCanvas(canvas));
      return {
        files: [{ file, name: `collage.${OUTPUTS[format].extension}` }],
        preview: file,
        notes: [`One picture of ${plan.width} × ${plan.height} px.`],
      };
    },
  };
  return <ImageListWorkspace config={config} />;
}
