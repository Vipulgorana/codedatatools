import { DIRECTIONS, type Direction, planJoin } from '../../engines/image-join';
import { OUTPUTS, type OutputFormat } from '../../engines/image-output';
import { ImageListWorkspace, type ImageListConfig } from './ImageListWorkspace';
import { canWriteWebp, encodeCanvas, freeCanvas, ImageProblem, makeCanvas } from './imageCanvas';

export function ImageMerger({ name }: { name: string }) {
  const config: ImageListConfig = {
    toolName: name,
    toolId: 'merge-images',
    icon: 'splitscreen',
    maxBytes: 50_000_000,
    maxFiles: 30,
    minFiles: 2,
    zipName: 'merged',
    options: (values) => [
      {
        type: 'select',
        id: 'direction',
        label: 'Layout',
        default: 'down',
        choices: Object.entries(DIRECTIONS).map(([value, label]) => ({ value, label })),
      },
      ...(values['direction'] === 'grid'
        ? [
            {
              type: 'number' as const,
              id: 'columns',
              label: 'Columns',
              default: 2,
              min: 1,
              max: 30,
            },
          ]
        : []),
      {
        type: 'select',
        id: 'match',
        label: 'Sizes',
        hint: 'Same width or height makes the larger images smaller, so that edges line up.',
        default: 'yes',
        choices: [
          { value: 'yes', label: 'Line up edges' },
          { value: 'no', label: 'Keep as they are' },
        ],
      },
      { type: 'number', id: 'gap', label: 'Gap (px)', default: 0, min: 0, max: 500 },
      {
        type: 'select',
        id: 'back',
        label: 'Background',
        default: '#ffffff',
        choices: [
          { value: '#ffffff', label: 'White' },
          { value: '#000000', label: 'Black' },
          { value: 'none', label: 'Transparent' },
        ],
      },
      {
        type: 'select',
        id: 'format',
        label: 'Save as',
        default: 'png',
        choices: [
          { value: 'png', label: 'PNG' },
          { value: 'jpeg', label: 'JPEG' },
          ...(canWriteWebp() ? [{ value: 'webp', label: 'WebP' }] : []),
        ],
      },
    ],
    make: async (images, values) => {
      const plan = planJoin(
        images.map(({ image }) => ({ width: image.naturalWidth, height: image.naturalHeight })),
        {
          direction: values['direction'] as Direction,
          columns: Number(values['columns'] ?? 2),
          gap: Number(values['gap']),
          isMatched: values['match'] === 'yes',
        },
      );
      if (!plan)
        throw new ImageProblem(
          'The joined image would be too large for a browser. Use fewer or smaller images.',
        );
      const format = values['format'] as OutputFormat;
      const back = String(values['back']);
      const { canvas, context } = makeCanvas(plan.width, plan.height);
      // JPEG has no transparency.
      const fill = back === 'none' ? (format === 'jpeg' ? '#ffffff' : null) : back;
      if (fill) {
        context.fillStyle = fill;
        context.fillRect(0, 0, plan.width, plan.height);
      }
      plan.places.forEach((p, i) => {
        const source = images[i]?.image;
        if (source) context.drawImage(source, p.x, p.y, p.width, p.height);
      });
      const file = await encodeCanvas(canvas, format, 0.93).finally(() => freeCanvas(canvas));
      return {
        files: [{ file, name: `merged.${OUTPUTS[format].extension}` }],
        preview: file,
        notes: [`One image of ${plan.width} × ${plan.height} px.`],
      };
    },
  };
  return <ImageListWorkspace config={config} />;
}
