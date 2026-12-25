import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'heic-to-jpg',
  slug: 'heic-to-jpg',
  name: 'HEIC to JPG',
  icon: 'image',
  shortDescription: 'Turn iPhone HEIC photos into JPG or PNG on your own device.',
  primaryCategory: 'image-tools',
  secondaryCategories: [],
  aliases: [
    'heic converter',
    'convert heic to jpg',
    'heif to jpg',
    'iphone photo to jpg',
    'heic to png',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['image-converter', 'image-compressor', 'remove-image-metadata'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 50000000,
    softBytes: 50000000,
    workerThresholdBytes: 50000000,
    timeoutMs: 5000,
  },
  engine: { module: 'heic', worker: 'never' },
  seo: {
    title: 'HEIC to JPG – Convert iPhone Photos Privately',
    description:
      'Convert HEIC and HEIF photos to JPG or PNG, up to 30 at a time. The photos are converted on your device and are not uploaded.',
  },
  references: [
    { title: 'ISO/IEC 23008-12: HEIF', url: 'https://www.iso.org/standard/83650.html' },
    { title: 'heic-to library and source code', url: 'https://github.com/hoppergee/heic-to' },
    { title: 'libheif decoder', url: 'https://github.com/strukturag/libheif' },
  ],
} satisfies ToolDefinition;
