import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'image-compressor',
  slug: 'image-compressor',
  name: 'Image Compressor',
  icon: 'compress',
  shortDescription: 'Make JPEG, PNG and WebP files smaller, or reach a size limit in KB.',
  primaryCategory: 'image-tools',
  secondaryCategories: [],
  aliases: [
    'compress jpeg',
    'compress png',
    'compress image to 100kb',
    'reduce image size in kb',
    'increase image size in kb',
    'photo compressor',
    'optimize images',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['image-resizer', 'image-converter', 'images-to-pdf', 'svg-to-png', 'zip-maker'],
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
  engine: { module: 'image-compress', worker: 'never' },
  seo: {
    title: 'Image Compressor – JPEG, PNG or a Set KB Size',
    description:
      'Compress JPEG, PNG and WebP images, or set the largest size in KB and get a file under it. Compare the result with the original before you save.',
  },
  references: [
    {
      title: 'MDN, Image file type and format guide',
      url: 'https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types',
    },
    { title: 'W3C, PNG Specification (Third Edition)', url: 'https://www.w3.org/TR/png-3/' },
    {
      title: 'HTML Standard, canvas.toBlob()',
      url: 'https://html.spec.whatwg.org/multipage/canvas.html#dom-canvas-toblob-dev',
    },
  ],
} satisfies ToolDefinition;
