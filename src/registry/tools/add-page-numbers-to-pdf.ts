import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'add-page-numbers-to-pdf',
  slug: 'add-page-numbers-to-pdf',
  name: 'Add Page Numbers to PDF',
  icon: 'counter_1',
  shortDescription: 'Write page numbers on a PDF, in the corner and style you choose.',
  primaryCategory: 'pdf-tools',
  secondaryCategories: [],
  aliases: [
    'number pdf pages',
    'pdf page numbering',
    'insert page numbers in pdf',
    'paginate pdf',
    'pdf page number',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['merge-pdf', 'watermark-pdf', 'organize-pdf', 'pdf-pages-per-sheet'],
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
  engine: { module: 'pdf-page-numbers', worker: 'never' },
  seo: {
    title: 'Add Page Numbers to PDF: Position and Style',
    description:
      'Number the pages of a PDF at the top or bottom, as 1, Page 1 or 1 / 9. Leave out the cover and start with any number.',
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
