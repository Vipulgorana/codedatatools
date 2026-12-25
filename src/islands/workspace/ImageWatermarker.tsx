import { MARK_COLORS, type Place, placeMark, PLACES } from '../../engines/image-watermark';
import { ImageBatchWorkspace, type ImageBatchConfig } from './ImageBatchWorkspace';
import { drawImage, ImageProblem } from './imageCanvas';
import { finishImage, outputOf, saveAs } from './imageSaving';

const FONT = 'Helvetica, Arial, sans-serif';
const choices = (list: Readonly<Record<string, string>>) =>
  Object.entries(list).map(([value, label]) => ({ value, label }));

export function ImageWatermarker({ name }: { name: string }) {
  const config: ImageBatchConfig = {
    toolName: name,
    toolId: 'watermark-image',
    icon: 'branding_watermark',
    maxBytes: 50_000_000,
    zipName: 'watermarked-images',
    options: () => [
      {
        type: 'text',
        id: 'text',
        label: 'Text',
        default: `© ${new Date().getFullYear()}`,
        placeholder: '© Your name',
      },
      {
        type: 'select',
        id: 'place',
        label: 'Position',
        default: 'bottom-right',
        choices: choices(PLACES),
      },
      {
        type: 'number',
        id: 'size',
        label: 'Size (%)',
        hint: 'Height of the letters, compared with the shorter side of the image.',
        default: 5,
        min: 1,
        max: 50,
      },
      {
        type: 'select',
        id: 'color',
        label: 'Color',
        default: '#ffffff',
        choices: choices(MARK_COLORS),
      },
      {
        type: 'number',
        id: 'opacity',
        label: 'Strength (%)',
        hint: '100 hides what is under the text.',
        default: 60,
        min: 5,
        max: 100,
      },
      saveAs(),
    ],
    process: async ({ name: file, info, image, values }) => {
      const text = String(values['text']).trim();
      if (!text) throw new ImageProblem('Type the text of the watermark first.');
      const [width, height] = [image.naturalWidth, image.naturalHeight];
      const format = outputOf(info, String(values['format']));
      const canvas = drawImage(image, {
        width,
        height,
        fill: format === 'jpeg' ? '#ffffff' : null,
      });
      const context = canvas.getContext('2d');
      if (!context) throw new ImageProblem('This browser cannot draw an image this large.');
      context.font = `bold 100px ${FONT}`;
      const { fontSize, spots } = placeMark(width, height, {
        place: values['place'] as Place,
        size: Number(values['size']),
        textWidth: context.measureText(text).width / 100,
      });
      const color = String(values['color']);
      context.font = `bold ${fontSize}px ${FONT}`;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.globalAlpha = Math.max(5, Math.min(100, Number(values['opacity']))) / 100;
      context.fillStyle = color;
      // A soft edge in the opposite color keeps the text readable on any background.
      context.shadowColor = color === '#000000' ? 'rgb(255 255 255 / 0.6)' : 'rgb(0 0 0 / 0.6)';
      context.shadowBlur = fontSize * 0.12;
      for (const { x, y, angle } of spots) {
        context.setTransform(1, 0, 0, 1, x, y);
        context.rotate(angle);
        context.fillText(text, 0, 0);
      }
      return finishImage(canvas, format, { name: file, info }, '-watermark');
    },
  };
  return <ImageBatchWorkspace config={config} />;
}
