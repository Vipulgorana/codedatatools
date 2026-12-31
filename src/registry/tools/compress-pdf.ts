import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'compress-pdf',
  slug: 'compress-pdf',
  name: 'Compress PDF',
  icon: 'compress',
  shortDescription: 'Make a PDF smaller, or get it under a size limit.',
  primaryCategory: 'pdf-tools',
  secondaryCategories: [],
  aliases: [
    'reduce pdf size',
    'pdf compressor',
    'shrink pdf',
    'make pdf smaller',
    'compress pdf to 100kb',
    'compress pdf to 200kb',
    'compress pdf to 500kb',
    'compress pdf to 1mb',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['image-compressor', 'split-pdf', 'merge-pdf', 'pdf-to-jpg', 'zip-maker'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-31',
  privacy: 'local',
  limits: {
    hardBytes: 100_000_000,
    softBytes: 100_000_000,
    workerThresholdBytes: 100_000_000,
    timeoutMs: 30000,
  },
  // The binding is for the settings and examples. Files go to the worker in src/engines/pdf-tasks.
  engine: { module: 'pdf-compress', worker: 'never' },
  seo: {
    title: 'Compress PDF – Reduce the File Size',
    description:
      'Make a PDF smaller by compressing its images, or type a limit such as 200 KB. Text stays sharp, and you can compare the pages first.',
  },
  references: [
    {
      title: 'PDF Association, ISO 32000-2 (PDF 2.0)',
      url: 'https://pdfa.org/resource/iso-32000-2/',
    },
    { title: 'ITU-T T.81: JPEG', url: 'https://www.w3.org/Graphics/JPEG/itu-t81.pdf' },
  ],
} satisfies ToolDefinition;
