import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Parser and preview: ADR-055.
export default {
  id: 'markdown-viewer',
  slug: 'markdown-viewer',
  name: 'Markdown Viewer',
  icon: 'description',
  shortDescription: 'Preview Markdown as you type and copy it as HTML.',
  primaryCategory: 'html-tools',
  secondaryCategories: ['text-tools'],
  aliases: [
    'markdown preview',
    'markdown to html',
    'md viewer',
    'readme preview',
    'markdown converter',
    'open md file',
    'markdown editor',
  ],
  template: 'transform',
  io: { input: ['markdown'], output: ['html'] },
  relatedToolIds: [
    'html-viewer',
    'html-formatter',
    'html-entity-encoder',
    'word-counter',
    'mermaid-editor',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-23',
  privacy: 'local',
  limits: {
    hardBytes: 2 * 1024 * 1024,
    softBytes: 256 * 1024,
    workerThresholdBytes: 32 * 1024,
    timeoutMs: 15000,
  },
  engine: { module: 'markdown-render', worker: 'threshold' },
  seo: {
    title: 'Markdown Viewer – Live Preview and HTML Output',
    description:
      'Open an .md file or type Markdown and see the formatted page at once. Tables and task lists work as on GitHub. Copy or download the result as HTML.',
  },
  references: [
    { title: 'CommonMark Specification 0.31.2', url: 'https://spec.commonmark.org/0.31.2/' },
    { title: 'GitHub Flavored Markdown Specification', url: 'https://github.github.com/gfm/' },
  ],
} satisfies ToolDefinition;
