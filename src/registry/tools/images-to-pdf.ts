import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'images-to-pdf',
  slug: 'images-to-pdf',
  name: 'Images to PDF',
  icon: 'picture_as_pdf',
  shortDescription: 'Put photos, scans and screenshots into one PDF, one image per page.',
  primaryCategory: 'image-tools',
  secondaryCategories: ['pdf-tools'],
  aliases: [
    'jpg to pdf',
    'jpeg to pdf',
    'png to pdf',
    'photo to pdf',
    'picture to pdf',
    'image to pdf',
    'webp to pdf',
    'combine images into pdf',
    'screenshot to pdf',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['merge-pdf', 'compress-pdf', 'image-resizer', 'image-compressor'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-24',
  privacy: 'local',
  limits: {
    hardBytes: 50_000_000,
    softBytes: 50_000_000,
    workerThresholdBytes: 50_000_000,
    timeoutMs: 30000,
  },
  engine: { module: 'pdf-images', worker: 'never' },
  seo: {
    title: 'Images to PDF – JPG and PNG to PDF',
    description:
      'Combine JPG, PNG and WebP images into one PDF. Set the order, page size and margins. The PDF is made in your browser, without an upload.',
  },
  references: [
    {
      title: 'PDF Association — ISO 32000-2 (PDF 2.0)',
      url: 'https://pdfa.org/resource/iso-32000-2/',
    },
    {
      title: 'MDN — CompressionStream',
      url: 'https://developer.mozilla.org/en-US/docs/Web/API/CompressionStream',
    },
  ],
} satisfies ToolDefinition;
