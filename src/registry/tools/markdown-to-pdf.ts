import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'markdown-to-pdf',
  slug: 'markdown-to-pdf',
  name: 'Markdown to PDF',
  icon: 'print',
  shortDescription: 'Preview Markdown with headings and tables and save it as a PDF.',
  primaryCategory: 'pdf-tools',
  secondaryCategories: [],
  aliases: ['md to pdf', 'convert markdown to pdf', 'readme to pdf'],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['markdown-viewer', 'text-to-pdf', 'html-to-markdown'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 2_000_000,
    softBytes: 2_000_000,
    workerThresholdBytes: 2_000_000,
    timeoutMs: 5000,
  },
  engine: { module: 'markdown-render', worker: 'never' },
  seo: {
    title: 'Markdown to PDF – Preview and Save as PDF',
    description:
      'Paste Markdown or open a .md file, check the preview and save it as a PDF from your browser’s print window.',
  },
  references: [{ title: 'CommonMark Spec', url: 'https://spec.commonmark.org/' }],
} satisfies ToolDefinition;
