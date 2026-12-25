import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'blur-image',
  slug: 'blur-image',
  name: 'Blur Image',
  icon: 'blur_on',
  shortDescription: 'Blur, pixelate or black out faces, names and numbers in a picture.',
  primaryCategory: 'image-tools',
  secondaryCategories: [],
  aliases: [
    'pixelate image',
    'blur face',
    'censor image',
    'blur part of image',
    'hide text in screenshot',
    'black out image',
    'blur photo',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['remove-image-metadata', 'crop-image', 'redact-pdf', 'watermark-image'],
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
  engine: { module: 'image-hide', worker: 'never' },
  seo: {
    title: 'Blur Image – Hide Faces, Names and Numbers',
    description:
      'Draw boxes over faces, licence plates or text in a screenshot and blur, pixelate or black them out. The picture stays on your device.',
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
