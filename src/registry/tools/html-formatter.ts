import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'html-formatter',
  slug: 'html-formatter',
  name: 'HTML Formatter',
  icon: 'html',
  shortDescription:
    'Format and indent HTML5 markup locally while preserving pre, textarea, script, and style blocks.',
  primaryCategory: 'html-tools',
  secondaryCategories: [],
  aliases: ['html beautifier', 'pretty print html', 'indent html'],
  template: 'transform',
  io: { input: ['html'], output: ['html'] },
  relatedToolIds: ['html-entity-encoder', 'html-entity-decoder', 'css-formatter'],
  featured: false,
  status: 'draft',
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
      'Format and indent HTML5 documents locally in your browser. Preserves pre, textarea, script, and style blocks verbatim with configurable indent and attribute wrapping.',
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
