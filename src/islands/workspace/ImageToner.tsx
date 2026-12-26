import { changeTone, findThreshold, TONES, type Tone } from '../../engines/image-tone';
import { ImageBatchWorkspace, type ImageBatchConfig } from './ImageBatchWorkspace';
import { drawImage, ImageProblem } from './imageCanvas';
import { finishImage, outputOf, saveAs } from './imageSaving';

export function ImageToner({ name }: { name: string }) {
  const config: ImageBatchConfig = {
    toolName: name,
    toolId: 'black-and-white-image',
    icon: 'contrast',
    maxBytes: 50_000_000,
    zipName: 'black-and-white-images',
    options: (values) => [
      {
        type: 'select',
        id: 'tone',
        label: 'Look',
        default: 'gray',
        choices: Object.entries(TONES).map(([value, label]) => ({ value, label })),
      },
      ...(values['tone'] === 'bw'
        ? [
            {
              type: 'number' as const,
              id: 'threshold',
              label: 'White from',
              hint: '0 finds the best value for each image. 1 to 255 sets it: higher makes more black.',
              default: 0,
              min: 0,
              max: 255,
            },
          ]
        : []),
      {
        type: 'number',
        id: 'brightness',
        label: 'Brightness',
        hint: 'From -100 to 100.',
        default: 0,
        min: -100,
        max: 100,
      },
      {
        type: 'number',
        id: 'contrast',
        label: 'Contrast',
        hint: 'From -100 to 100. Gray photos often look better with 10 to 20.',
        default: 0,
        min: -100,
        max: 100,
      },
      saveAs(),
    ],
    process: async ({ name: file, info, image, values }) => {
      const [width, height] = [image.naturalWidth, image.naturalHeight];
      const format = outputOf(info, String(values['format']));
      const canvas = drawImage(image, {
        width,
        height,
        fill: format === 'jpeg' ? '#ffffff' : null,
      });
      const context = canvas.getContext('2d');
      if (!context) throw new ImageProblem('This browser cannot draw an image this large.');
      const picture = context.getImageData(0, 0, width, height);
      const tone = values['tone'] as Tone;
      changeTone(picture.data, {
        tone,
        brightness: Number(values['brightness']),
        contrast: Number(values['contrast']),
        // Searching for it reads every pixel once more, and only black and white uses it.
        threshold: tone === 'bw' ? Number(values['threshold']) || findThreshold(picture.data) : 0,
      });
      context.putImageData(picture, 0, 0);
      const suffix = { gray: '-gray', bw: '-black-white', sepia: '-sepia', invert: '-inverted' };
      return finishImage(canvas, format, { name: file, info }, suffix[tone]);
    },
  };
  return <ImageBatchWorkspace config={config} />;
}
