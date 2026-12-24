import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'pdf-pages-per-sheet',
  slug: 'pdf-pages-per-sheet',
  name: 'PDF Pages per Sheet',
  icon: 'grid_view',
  shortDescription: 'Put 2, 4 or more PDF pages on one sheet, or make a booklet to fold.',
  primaryCategory: 'pdf-tools',
  secondaryCategories: [],
  aliases: [
    'n-up pdf',
    'multiple pages per sheet',
    '2 pages on one sheet pdf',
    '4 pages per sheet',
    'pdf booklet maker',
    'booklet printing',
    'print pdf booklet',
    'pdf handout',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['organize-pdf', 'rotate-pdf', 'add-page-numbers-to-pdf', 'merge-pdf'],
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
  engine: { module: 'pdf-sheet', worker: 'never' },
  seo: {
    title: 'PDF Pages per Sheet and Booklet Maker',
    description:
      'Save paper: put 2, 4, 6, 9 or 16 PDF pages on one A4, A3 or Letter sheet, or sort them into a booklet that you print and fold.',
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
