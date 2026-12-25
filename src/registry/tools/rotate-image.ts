import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'rotate-image',
  slug: 'rotate-image',
  name: 'Rotate Image',
  icon: 'rotate_right',
  shortDescription: 'Turn, straighten or mirror images, one or many at once.',
  primaryCategory: 'image-tools',
  secondaryCategories: [],
  aliases: [
    'flip image',
    'mirror image',
    'rotate photo',
    'turn image',
    'straighten image',
    'image flipper',
    'rotate picture 90 degrees',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['image-resizer', 'black-and-white-image', 'rotate-pdf', 'image-converter'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 50_000_000,
    softBytes: 50_000_000,
    workerThresholdBytes: 50_000_000,
    timeoutMs: 30000,
  },
  engine: { module: 'image-rotate', worker: 'never' },
  seo: {
    title: 'Rotate Image – Turn, Flip or Straighten',
    description:
      'Turn photos by 90 or 180 degrees, straighten a crooked horizon by any angle, or mirror them. Up to 30 images at once, saved as JPEG, PNG or WebP.',
  },
  references: [
    {
      title: 'HTML Standard — Drawing images to the canvas',
      url: 'https://html.spec.whatwg.org/multipage/canvas.html#drawing-images',
    },
    {
      title: 'MDN — Image file type and format guide',
      url: 'https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types',
    },
  ],
} satisfies ToolDefinition;
