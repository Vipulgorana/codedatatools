import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'pdf-to-text',
  slug: 'pdf-to-text',
  name: 'PDF to Text',
  icon: 'article',
  shortDescription: 'Copy the text out of a PDF, with or without its columns.',
  primaryCategory: 'pdf-tools',
  secondaryCategories: [],
  aliases: [
    'pdf to txt',
    'extract text from pdf',
    'pdf text extractor',
    'copy text from pdf',
    'convert pdf to text',
    'pdf to word text',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['text'] },
  relatedToolIds: ['extract-images-from-pdf', 'pdf-to-jpg', 'word-counter', 'split-pdf'],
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
  engine: { module: 'pdf-to-text', worker: 'never' },
  seo: {
    title: 'PDF to Text – Extract Text From a PDF',
    description:
      'Save the text of a PDF as a plain text file. Keep the columns of a table or get running text, for all pages or some.',
  },
  references: [
    {
      title: 'PDF Association — ISO 32000-2 (PDF 2.0)',
      url: 'https://pdfa.org/resource/iso-32000-2/',
    },
    { title: 'PDF.js, the PDF reader of Firefox', url: 'https://mozilla.github.io/pdf.js/' },
  ],
} satisfies ToolDefinition;
