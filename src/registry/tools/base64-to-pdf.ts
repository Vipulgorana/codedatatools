import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'base64-to-pdf',
  slug: 'base64-to-pdf',
  name: 'Base64 to PDF',
  icon: 'picture_as_pdf',
  shortDescription: 'Turn Base64 text back into a PDF file and download it.',
  primaryCategory: 'encoding-tools',
  secondaryCategories: ['pdf-tools'],
  aliases: ['base64 pdf decoder', 'decode base64 to pdf', 'base64 to file'],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['base64-to-image', 'base64-decoder', 'pdf-to-text'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 25_000_000,
    softBytes: 25_000_000,
    workerThresholdBytes: 25_000_000,
    timeoutMs: 5000,
  },
  engine: { module: 'base64-pdf', worker: 'never' },
  seo: {
    title: 'Base64 to PDF – Decode and Download',
    description:
      'Paste the Base64 text of a PDF, with or without a data prefix, check that it really is a PDF and download the file.',
  },
  references: [{ title: 'RFC 4648: Base64', url: 'https://www.rfc-editor.org/rfc/rfc4648' }],
} satisfies ToolDefinition;
