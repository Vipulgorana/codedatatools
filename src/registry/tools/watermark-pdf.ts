import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'watermark-pdf',
  slug: 'watermark-pdf',
  name: 'Watermark PDF',
  icon: 'branding_watermark',
  shortDescription: 'Write DRAFT, a name or any other text across the pages of a PDF.',
  primaryCategory: 'pdf-tools',
  secondaryCategories: [],
  aliases: [
    'add watermark to pdf',
    'pdf watermark',
    'stamp pdf',
    'put text on pdf',
    'confidential stamp pdf',
    'draft watermark',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['protect-pdf', 'add-page-numbers-to-pdf', 'flatten-pdf', 'pdf-to-jpg'],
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
  engine: { module: 'pdf-watermark', worker: 'never' },
  seo: {
    title: 'Watermark PDF – Add Text Across Pages',
    description:
      'Put a see-through text such as DRAFT, a name or a date on every page of a PDF. Choose the direction, size, color and strength.',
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
