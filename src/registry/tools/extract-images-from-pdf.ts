import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'extract-images-from-pdf',
  slug: 'extract-images-from-pdf',
  name: 'Extract Images from PDF',
  icon: 'photo_library',
  shortDescription: 'Save the photos and pictures inside a PDF in their original size.',
  primaryCategory: 'pdf-tools',
  secondaryCategories: [],
  aliases: [
    'pdf image extractor',
    'get pictures out of pdf',
    'save images from pdf',
    'export images from pdf',
    'pull images from pdf',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: [
    'pdf-to-jpg',
    'image-converter',
    'image-compressor',
    'pdf-to-text',
    'base64-to-pdf',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 100_000_000,
    softBytes: 100_000_000,
    workerThresholdBytes: 100_000_000,
    timeoutMs: 30000,
  },
  // The binding is for the settings and examples. Files go to the worker in src/engines/pdf-tasks.
  engine: { module: 'pdf-extract-images', worker: 'never' },
  seo: {
    title: 'Extract Images from PDF in Full Size',
    description:
      'Get the photos out of a PDF in the size and quality in which they were put in. JPEG photos come out unchanged, others as PNG.',
  },
  references: [
    {
      title: 'PDF Association, ISO 32000-2 (PDF 2.0)',
      url: 'https://pdfa.org/resource/iso-32000-2/',
    },
    { title: 'W3C: Portable Network Graphics (PNG)', url: 'https://www.w3.org/TR/png-3/' },
  ],
} satisfies ToolDefinition;
