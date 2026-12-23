import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'html-formatter',
  slug: 'html-formatter',
  name: 'HTML Formatter',
  icon: 'html',
  shortDescription: 'Indent HTML so nested tags and missing closing tags stand out.',
  primaryCategory: 'html-tools',
  secondaryCategories: [],
  aliases: ['html beautifier', 'pretty print html', 'indent html'],
  template: 'transform',
  io: { input: ['html'], output: ['html'] },
  relatedToolIds: [
    'html-viewer',
    'markdown-viewer',
    'html-entity-encoder',
    'html-entity-decoder',
    'css-formatter',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-23',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'html-format', worker: 'threshold' },
  seo: {
    title: 'HTML Formatter Online – Beautify & Indent HTML',
    description:
      'Indent HTML pages, templates and snippets so the tag structure is visible. Script, style, pre and textarea stay untouched and nothing is executed.',
  },
  references: [
    {
      title: 'WHATWG HTML Living Standard — Parsing & elements',
      url: 'https://html.spec.whatwg.org/multipage/syntax.html',
    },
    {
      title: 'MDN — Void elements and whitespace handling in HTML',
      url: 'https://developer.mozilla.org/en-US/docs/Glossary/Void_element',
    },
  ],
} satisfies ToolDefinition;
