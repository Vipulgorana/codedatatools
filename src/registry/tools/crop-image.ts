import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'crop-image',
  slug: 'crop-image',
  name: 'Crop Image',
  icon: 'crop',
  shortDescription: 'Cut out part of a picture, freely or in a fixed shape.',
  primaryCategory: 'image-tools',
  secondaryCategories: [],
  aliases: [
    'image cropper',
    'crop photo',
    'crop picture online',
    'crop to square',
    'crop image to size',
    'photo cutter',
    'trim image',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: [
    'image-resizer',
    'round-image-corners',
    'split-image',
    'blur-image',
    'add-border-to-image',
    'aspect-ratio-calculator',
    'rotate-image',
    'passport-photo-maker',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-31',
  privacy: 'local',
  limits: {
    hardBytes: 50_000_000,
    softBytes: 50_000_000,
    workerThresholdBytes: 50_000_000,
    timeoutMs: 30000,
  },
  engine: { module: 'image-crop', worker: 'never' },
  seo: {
    title: 'Crop Image – Free or in a Fixed Shape',
    description:
      'Drag a frame over your photo or type exact pixels. Keep it square, 4:5, 16:9 or any shape, and save the part you want without uploading.',
  },
  references: [
    {
      title: 'HTML Standard, Drawing images to the canvas',
      url: 'https://html.spec.whatwg.org/multipage/canvas.html#drawing-images',
    },
    {
      title: 'MDN, Image file type and format guide',
      url: 'https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types',
    },
  ],
} satisfies ToolDefinition;
