import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'pdf-to-jpg',
  slug: 'pdf-to-jpg',
  name: 'PDF to JPG',
  icon: 'image',
  shortDescription: 'Save the pages of a PDF as JPEG, PNG or WebP images.',
  primaryCategory: 'pdf-tools',
  secondaryCategories: [],
  aliases: [
    'pdf to jpeg',
    'pdf to png',
    'pdf to image',
    'convert pdf to jpg',
    'pdf to picture',
    'pdf to webp',
    'pdf screenshot',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: [
    'images-to-pdf',
    'split-pdf',
    'image-compressor',
    'image-converter',
    'extract-images-from-pdf',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-28',
  privacy: 'local',
  limits: {
    hardBytes: 100_000_000,
    softBytes: 100_000_000,
    workerThresholdBytes: 100_000_000,
    timeoutMs: 30000,
  },
  // The binding is for the settings and examples. Files go to the worker in src/engines/pdf-tasks.
  engine: { module: 'pdf-to-image', worker: 'never' },
  seo: {
    title: 'PDF to JPG – Convert Pages to Images',
    description:
      'Turn PDF pages into JPG, PNG or WebP images at 96, 150 or 300 dpi. Convert every page or only the ones you type.',
  },
  references: [
    {
      title: 'PDF Association, ISO 32000-2 (PDF 2.0)',
      url: 'https://pdfa.org/resource/iso-32000-2/',
    },
    { title: 'PDF.js, the PDF reader of Firefox', url: 'https://mozilla.github.io/pdf.js/' },
  ],
} satisfies ToolDefinition;
