import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'redact-pdf',
  slug: 'redact-pdf',
  name: 'Redact PDF',
  icon: 'ink_eraser',
  shortDescription: 'Black out names and numbers in a PDF so that nobody can get them back.',
  primaryCategory: 'pdf-tools',
  secondaryCategories: [],
  aliases: [
    'black out pdf',
    'pdf redaction',
    'censor pdf',
    'hide text in pdf',
    'remove text from pdf',
    'blackout text in pdf',
    'anonymize pdf',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['edit-pdf-metadata', 'protect-pdf', 'flatten-pdf', 'pdf-to-text'],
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
  engine: { module: 'pdf-redact', worker: 'never' },
  seo: {
    title: 'Redact PDF – Black Out Text for Good',
    description:
      'Cover names, account numbers and signatures in a PDF. The text under the boxes is removed from the file and cannot be copied.',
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
