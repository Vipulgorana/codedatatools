import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'flatten-pdf',
  slug: 'flatten-pdf',
  name: 'Flatten PDF',
  icon: 'layers',
  shortDescription: 'Turn form fields and comments into a fixed part of the pages.',
  primaryCategory: 'pdf-tools',
  secondaryCategories: [],
  aliases: [
    'flatten pdf form',
    'make pdf form not editable',
    'pdf flattener',
    'lock form fields',
    'merge comments into pdf',
    'print pdf with comments',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['protect-pdf', 'compress-pdf', 'watermark-pdf', 'edit-pdf-metadata'],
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
  engine: { module: 'pdf-flatten', worker: 'never' },
  seo: {
    title: 'Flatten PDF – Fix Form Fields and Comments',
    description:
      'Make the answers in a PDF form and the comments part of the page, so that nobody can change them and every program shows them.',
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
