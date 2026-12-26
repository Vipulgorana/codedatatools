import { hexColor } from '../../engines/image-border';
import {
  CAPTION_STYLES,
  type Caption,
  LINE_HEIGHT,
  placeCaptions,
} from '../../engines/image-caption';
import { ImageBatchWorkspace, type ImageBatchConfig } from './ImageBatchWorkspace';
import { drawImage, ImageProblem } from './imageCanvas';
import { finishImage, outputOf, saveAs } from './imageSaving';

const MEME_FONT = "Impact, 'Arial Narrow Bold', 'Arial Black', sans-serif";
const PLAIN_FONT = 'Helvetica, Arial, sans-serif';

const COLORS = [
  { value: '#ffffff', label: 'White' },
  { value: '#000000', label: 'Black' },
  { value: '#facc15', label: 'Yellow' },
  { value: '#dc2626', label: 'Red' },
  { value: '#2563eb', label: 'Blue' },
];
/** Black around light letters and white around dark ones. */
const contrast = (color: string) =>
  color === '#000000' || color === '#2563eb' ? '#ffffff' : '#000000';

const field = (id: string, label: string, placeholder: string, value = '') => ({
  type: 'text' as const,
  id,
  label,
  placeholder,
  default: value,
});

export function MemeMaker({ name }: { name: string }) {
  const config: ImageBatchConfig = {
    toolName: name,
    toolId: 'meme-maker',
    icon: 'text_fields',
    maxBytes: 50_000_000,
    zipName: 'captioned-images',
    options: (values) => [
      field('top', 'Top text', 'When the file is named final', 'Top text'),
      field('bottom', 'Bottom text', 'And then final_v2', 'Bottom text'),
      field('more', 'More text', 'Anywhere on the image'),
      ...(String(values['more'] ?? '').trim()
        ? (['x', 'y'] as const).map((axis) => ({
            type: 'number' as const,
            id: axis,
            label: axis === 'x' ? 'More text: across (%)' : 'More text: down (%)',
            default: 50,
            min: 0,
            max: 100,
          }))
        : []),
      {
        type: 'select',
        id: 'style',
        label: 'Style',
        default: 'meme',
        choices: Object.entries(CAPTION_STYLES).map(([value, label]) => ({ value, label })),
      },
      {
        type: 'number',
        id: 'size',
        label: 'Size (%)',
        hint: 'Height of the letters, compared with the shorter side of the image.',
        default: 10,
        min: 2,
        max: 40,
      },
      { type: 'select', id: 'color', label: 'Color', default: '#ffffff', choices: COLORS },
      saveAs(),
    ],
    process: async ({ name: file, info, image, values }) => {
      const style = String(values['style']);
      const captions: Caption[] = [
        { text: String(values['top']), x: 50, y: 0, anchor: 'top' },
        { text: String(values['bottom']), x: 50, y: 100, anchor: 'bottom' },
        {
          text: String(values['more'] ?? ''),
          x: Number(values['x'] ?? 50),
          y: Number(values['y'] ?? 50),
          anchor: 'middle',
        },
      ];
      if (!captions.some((c) => c.text.trim()))
        throw new ImageProblem('Type the text for the image first.');
      if (style === 'meme') for (const c of captions) c.text = c.text.toLocaleUpperCase();
      const [width, height] = [image.naturalWidth, image.naturalHeight];
      const format = outputOf(info, String(values['format']));
      const canvas = drawImage(image, {
        width,
        height,
        fill: format === 'jpeg' ? '#ffffff' : null,
      });
      const context = canvas.getContext('2d');
      if (!context) throw new ImageProblem('This browser cannot draw an image this large.');
      const font = (size: number) =>
        style === 'meme' ? `${size}px ${MEME_FONT}` : `bold ${size}px ${PLAIN_FONT}`;
      context.font = font(100);
      const blocks = placeCaptions(
        width,
        height,
        captions,
        Number(values['size']),
        (line) => context.measureText(line).width / 100,
      );
      const color = hexColor(String(values['color'])) ?? '#ffffff';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.lineJoin = 'round';
      for (const { fontSize, lines } of blocks) {
        context.font = font(fontSize);
        for (const line of lines) {
          if (style === 'band') {
            const wide = context.measureText(line.text).width + fontSize * 0.6;
            const tall = fontSize * LINE_HEIGHT;
            context.fillStyle = contrast(color);
            context.fillRect(line.x - wide / 2, line.y - tall / 2, wide, tall);
          }
          if (style === 'meme') {
            context.strokeStyle = contrast(color);
            context.lineWidth = fontSize * 0.16;
            context.strokeText(line.text, line.x, line.y);
          }
          context.fillStyle = color;
          context.fillText(line.text, line.x, line.y);
        }
      }
      return finishImage(canvas, format, { name: file, info }, '-text');
    },
  };
  return <ImageBatchWorkspace config={config} />;
}
