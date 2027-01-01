import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'image-converter',
  slug: 'image-converter',
  name: 'Image Converter',
  icon: 'swap_horiz',
  shortDescription: 'Convert images between JPEG, PNG and WebP, one or many at a time.',
  primaryCategory: 'image-tools',
  secondaryCategories: [],
  aliases: [
    'png to jpg',
    'jpg to png',
    'webp to png',
    'webp to jpg',
    'png to webp',
    'jpg to webp',
    'avif to jpg',
    'gif to png',
    'bmp to jpg',
    'photo converter',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: [
    'image-compressor',
    'image-resizer',
    'images-to-pdf',
    'svg-to-png',
    'heic-to-jpg',
    'black-and-white-image',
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
  engine: { module: 'image-convert', worker: 'never' },
  seo: {
    title: 'Image Converter – JPG, PNG and WebP',
    description:
      'Convert PNG to JPG, WebP to PNG and more, up to 30 images at once. Your browser does the work, so the images are not uploaded.',
  },
  references: [
    {
      title: 'MDN, Image file type and format guide',
      url: 'https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types',
    },
    {
      title: 'HTML Standard, canvas.toBlob()',
      url: 'https://html.spec.whatwg.org/multipage/canvas.html#dom-canvas-toblob-dev',
    },
  ],
} satisfies ToolDefinition;
