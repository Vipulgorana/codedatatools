import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'black-and-white-image',
  slug: 'black-and-white-image',
  name: 'Black and White Image',
  icon: 'contrast',
  shortDescription: 'Turn color images gray, pure black and white, sepia or inverted.',
  primaryCategory: 'image-tools',
  secondaryCategories: [],
  aliases: [
    'grayscale image',
    'photo to black and white',
    'image to grayscale',
    'invert image colors',
    'sepia filter',
    'black and white photo converter',
    'negative image',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['image-color-picker', 'watermark-image', 'image-compressor', 'image-converter'],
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
  engine: { module: 'image-tone', worker: 'never' },
  seo: {
    title: 'Black and White Image – Gray, Sepia, Invert',
    description:
      'Make photos gray, scans pure black and white, or invert the colors. Set brightness and contrast, and change up to 30 images at once.',
  },
  references: [
    {
      title: 'ITU-R BT.709 — Luma coefficients for red, green and blue',
      url: 'https://www.itu.int/rec/R-REC-BT.709',
    },
    {
      title: 'HTML Standard — Drawing images to the canvas',
      url: 'https://html.spec.whatwg.org/multipage/canvas.html#drawing-images',
    },
  ],
} satisfies ToolDefinition;
