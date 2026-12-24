import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'organize-pdf',
  slug: 'organize-pdf',
  name: 'Organize PDF',
  icon: 'photo_library',
  shortDescription: 'Move, turn, duplicate and delete the pages of a PDF.',
  primaryCategory: 'pdf-tools',
  secondaryCategories: [],
  aliases: [
    'rearrange pdf pages',
    'reorder pdf pages',
    'delete pages from pdf',
    'remove pdf pages',
    'rotate pdf',
    'rotate pdf pages',
    'turn pdf',
    'sort pdf pages',
    'pdf page editor',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['merge-pdf', 'split-pdf', 'compress-pdf', 'protect-pdf'],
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
  engine: { module: 'pdf-organize', worker: 'never' },
  seo: {
    title: 'Organize PDF – Reorder, Rotate, Delete Pages',
    description:
      'See every page of a PDF, then drag pages to a new place, turn the ones that lie sideways, or delete the ones nobody needs.',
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
