import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'rotate-pdf',
  slug: 'rotate-pdf',
  name: 'Rotate PDF',
  icon: 'rotate_right',
  shortDescription: 'Turn all pages of a PDF, or only the odd, even or wide ones.',
  primaryCategory: 'pdf-tools',
  secondaryCategories: [],
  aliases: [
    'turn pdf',
    'flip pdf upside down',
    'rotate pdf pages',
    'rotate pdf 90 degrees',
    'save rotated pdf',
    'pdf rotator',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['organize-pdf', 'split-pdf', 'merge-pdf', 'pdf-pages-per-sheet', 'crop-pdf'],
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
  engine: { module: 'pdf-rotate', worker: 'never' },
  seo: {
    title: 'Rotate PDF – Turn Pages and Save',
    description:
      'Turn sideways or upside-down PDF pages and save them that way. Works on all pages, only odd, even or wide ones, or a list.',
  },
  references: [
    {
      title: 'PDF Association, ISO 32000-2 (PDF 2.0)',
      url: 'https://pdfa.org/resource/iso-32000-2/',
    },
    {
      title: 'RFC 8118: The application/pdf Media Type',
      url: 'https://www.rfc-editor.org/rfc/rfc8118',
    },
  ],
} satisfies ToolDefinition;
