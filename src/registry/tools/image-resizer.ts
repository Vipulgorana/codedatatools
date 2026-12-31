import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'image-resizer',
  slug: 'image-resizer',
  name: 'Image Resizer',
  icon: 'photo_size_select_large',
  shortDescription: 'Resize images by pixels, percent or a common size, with or without cropping.',
  primaryCategory: 'image-tools',
  secondaryCategories: [],
  aliases: [
    'resize image',
    'photo resizer',
    'change image size',
    'resize image in pixels',
    'image size changer',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: [
    'image-compressor',
    'image-converter',
    'images-to-pdf',
    'image-color-picker',
    'aspect-ratio-calculator',
    'passport-photo-maker',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-30',
  privacy: 'local',
  limits: {
    hardBytes: 50_000_000,
    softBytes: 50_000_000,
    workerThresholdBytes: 50_000_000,
    timeoutMs: 30000,
  },
  engine: { module: 'image-resize', worker: 'never' },
  seo: {
    title: 'Image Resizer – By Pixels, Percent or Preset',
    description:
      'Resize up to 30 images to a width, height, percentage or common size. Keep the proportions, crop to fill or stretch, and save as JPEG, PNG or WebP.',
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
