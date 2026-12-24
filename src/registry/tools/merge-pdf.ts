import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'merge-pdf',
  slug: 'merge-pdf',
  name: 'Merge PDF',
  icon: 'merge',
  shortDescription: 'Put several PDF files, or some of their pages, into one PDF.',
  primaryCategory: 'pdf-tools',
  secondaryCategories: [],
  aliases: [
    'combine pdf',
    'join pdf',
    'pdf merger',
    'pdf joiner',
    'append pdf',
    'pdf combiner',
    'put pdfs together',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['split-pdf', 'organize-pdf', 'compress-pdf', 'images-to-pdf'],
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
  engine: { module: 'pdf-merge', worker: 'never' },
  seo: {
    title: 'Merge PDF – Combine PDF Files Into One',
    description:
      'Combine PDF files in the order you choose, whole or only some pages. Bookmarks, links and form fields are kept. The files are not uploaded.',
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
