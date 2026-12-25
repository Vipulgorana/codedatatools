import { removeMetadata } from '../../engines/image-metadata';
import { outputName } from '../../engines/image-output';
import { ImageBatchWorkspace, type ImageBatchConfig } from './ImageBatchWorkspace';
import { ImageProblem } from './imageCanvas';

const EXTENSIONS = { jpeg: 'jpeg', png: 'png', webp: 'webp' } as const;

export function ImageCleaner({ name }: { name: string }) {
  const config: ImageBatchConfig = {
    toolName: name,
    toolId: 'remove-image-metadata',
    icon: 'photo_camera',
    maxBytes: 50_000_000,
    zipName: 'clean-photos',
    options: () => [],
    process: async ({ name: file, file: blob, info, image }) => {
      const format = EXTENSIONS[info.format as keyof typeof EXTENSIONS];
      if (!format) throw new ImageProblem('This works for JPEG, PNG and WebP files.');
      const made = removeMetadata(new Uint8Array(await blob.arrayBuffer()));
      if (!made) throw new ImageProblem('The file is damaged, so it could not be read.');
      return {
        file: new Blob([made.bytes], { type: `image/${format}` }),
        name: outputName(file, format, '-clean'),
        width: image.naturalWidth,
        height: image.naturalHeight,
        notes: made.found.length
          ? [
              'Found and removed:',
              ...made.found.map((f) => (f.value === 'yes' ? f.label : `${f.label}: ${f.value}`)),
            ]
          : ['No camera, place or text data found in this file.'],
      };
    },
  };
  return <ImageBatchWorkspace config={config} />;
}
