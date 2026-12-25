import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'html-to-markdown',
  slug: 'html-to-markdown',
  name: 'HTML to Markdown Converter',
  icon: 'notes',
  shortDescription: 'Turn a page or an e-mail into clean Markdown.',
  primaryCategory: 'html-tools',
  secondaryCategories: ['text-tools'],
  aliases: ['html to md', 'html2md', 'convert html to markdown', 'web page to markdown'],
  template: 'transform',
  io: { input: ['html'], output: ['markdown'] },
  relatedToolIds: ['markdown-viewer', 'html-viewer', 'csv-to-markdown', 'html-formatter'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 5 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 64 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'html-to-markdown', worker: 'threshold' },
  seo: {
    title: 'HTML to Markdown Converter',
    description:
      'Paste HTML and get Markdown with headings, lists, tables, links and code. Leaves out scripts and styles, and handles text from Google Docs.',
  },
  references: [
    { title: 'CommonMark Specification', url: 'https://spec.commonmark.org/' },
    { title: 'GitHub Flavored Markdown', url: 'https://github.github.com/gfm/' },
  ],
} satisfies ToolDefinition;
