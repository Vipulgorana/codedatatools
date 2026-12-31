import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'watermark-image',
  slug: 'watermark-image',
  name: 'Watermark Image',
  icon: 'branding_watermark',
  shortDescription: 'Write your name or a copyright line on images, once or repeated.',
  primaryCategory: 'image-tools',
  secondaryCategories: [],
  aliases: [
    'add watermark to photo',
    'photo watermark',
    'add text to image',
    'copyright photo',
    'watermark maker',
    'watermark photos in bulk',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: [
    'watermark-pdf',
    'image-resizer',
    'image-compressor',
    'round-image-corners',
    'meme-maker',
    'rotate-image',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-28',
  privacy: 'local',
  limits: {
    hardBytes: 50_000_000,
    softBytes: 50_000_000,
    workerThresholdBytes: 50_000_000,
    timeoutMs: 30000,
  },
  engine: { module: 'image-watermark', worker: 'never' },
  seo: {
    title: 'Watermark Image – Add Text to Your Photos',
    description:
      'Put your name, a copyright line or a word like DRAFT on up to 30 photos at once. Choose position, size, color and strength, or repeat the text.',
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
