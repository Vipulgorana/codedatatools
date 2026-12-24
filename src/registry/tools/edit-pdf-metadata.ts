import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'edit-pdf-metadata',
  slug: 'edit-pdf-metadata',
  name: 'Edit PDF Metadata',
  icon: 'info',
  shortDescription: 'See, change or remove the title, author and dates inside a PDF.',
  primaryCategory: 'pdf-tools',
  secondaryCategories: [],
  aliases: [
    'pdf metadata viewer',
    'remove metadata from pdf',
    'pdf metadata editor',
    'pdf properties',
    'change pdf title',
    'pdf author remover',
    'pdf metadata remover',
    'change pdf author',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['protect-pdf', 'flatten-pdf', 'compress-pdf', 'unlock-pdf'],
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
  engine: { module: 'pdf-metadata', worker: 'never' },
  seo: {
    title: 'Edit PDF Metadata – View, Change, Remove',
    description:
      'See who and what a PDF names as its author, program and date. Change the title and author, or remove every detail before sending.',
  },
  references: [
    {
      title: 'PDF Association — ISO 32000-2 (PDF 2.0)',
      url: 'https://pdfa.org/resource/iso-32000-2/',
    },
    { title: 'ISO 16684-1: XMP', url: 'https://www.iso.org/standard/75163.html' },
  ],
} satisfies ToolDefinition;
