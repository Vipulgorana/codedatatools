import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'crop-pdf',
  slug: 'crop-pdf',
  name: 'Crop PDF',
  icon: 'crop',
  shortDescription: 'Cut the margins off PDF pages, by hand or automatically.',
  primaryCategory: 'pdf-tools',
  secondaryCategories: [],
  aliases: [
    'pdf cropper',
    'trim pdf margins',
    'cut pdf page',
    'remove white space from pdf',
    'pdf margin remover',
    'crop pdf pages',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['pdf-pages-per-sheet', 'organize-pdf', 'rotate-pdf', 'pdf-to-jpg'],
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
  engine: { module: 'pdf-crop', worker: 'never' },
  seo: {
    title: 'Crop PDF – Trim Margins and White Edges',
    description:
      'Drag a frame over the page or type the margins in millimeters. Crop one page or all, and find the white edges of a scan or slide.',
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
