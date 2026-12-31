import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'text-to-pdf',
  slug: 'text-to-pdf',
  name: 'Text to PDF',
  icon: 'picture_as_pdf',
  shortDescription: 'Turn plain text into a PDF with your choice of paper, font and size.',
  primaryCategory: 'pdf-tools',
  secondaryCategories: [],
  aliases: ['txt to pdf', 'convert text to pdf', 'text file to pdf'],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['markdown-to-pdf', 'images-to-pdf', 'pdf-to-text'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-31',
  privacy: 'local',
  limits: {
    hardBytes: 2_000_000,
    softBytes: 2_000_000,
    workerThresholdBytes: 2_000_000,
    timeoutMs: 5000,
  },
  engine: { module: 'text-pdf', worker: 'never' },
  seo: {
    title: 'Text to PDF – Make a PDF From Plain Text',
    description:
      'Type text or open a .txt file, choose A4 or Letter, a font and a size, and download the PDF. Made in your browser.',
  },
  references: [
    { title: 'PDF Association: ISO 32000-2', url: 'https://pdfa.org/resource/iso-32000-2/' },
  ],
} satisfies ToolDefinition;
