import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'split-pdf',
  slug: 'split-pdf',
  name: 'Split PDF',
  icon: 'content_cut',
  shortDescription: 'Take pages out of a PDF or cut it into several files.',
  primaryCategory: 'pdf-tools',
  secondaryCategories: [],
  aliases: [
    'extract pages from pdf',
    'pdf splitter',
    'separate pdf pages',
    'cut pdf',
    'pdf page extractor',
    'save one page of a pdf',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['merge-pdf', 'organize-pdf', 'pdf-to-jpg', 'compress-pdf'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-24',
  privacy: 'local',
  limits: {
    hardBytes: 100_000_000,
    softBytes: 100_000_000,
    workerThresholdBytes: 100_000_000,
    timeoutMs: 30000,
  },
  // The binding is for the settings and examples. Files go to the worker in src/engines/pdf-tasks.
  engine: { module: 'pdf-split', worker: 'never' },
  seo: {
    title: 'Split PDF – Extract Pages From a PDF',
    description:
      'Save single pages or page ranges of a PDF as new files, or cut it every few pages. Click the pages you want and download them.',
  },
  references: [
    {
      title: 'PDF Association — ISO 32000-2 (PDF 2.0)',
      url: 'https://pdfa.org/resource/iso-32000-2/',
    },
    {
      title: 'RFC 8118: The application/pdf Media Type',
      url: 'https://www.rfc-editor.org/rfc/rfc8118',
    },
  ],
} satisfies ToolDefinition;
