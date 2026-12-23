import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Security model: ADR-050.
export default {
  id: 'html-viewer',
  slug: 'html-viewer',
  name: 'HTML Viewer',
  icon: 'html',
  shortDescription: 'Preview HTML and inline CSS with scripts and remote files blocked.',
  primaryCategory: 'html-tools',
  secondaryCategories: [],
  aliases: ['html preview', 'view html', 'render html', 'open html file'],
  template: 'transform',
  io: { input: ['html'], output: ['report'] },
  relatedToolIds: [
    'html-formatter',
    'markdown-viewer',
    'svg-viewer',
    'html-entity-decoder',
    'css-formatter',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-23',
  privacy: 'local',
  limits: {
    hardBytes: 2 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 2 * 1024 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'html-preview', worker: 'never' },
  seo: {
    title: 'HTML Viewer Online – Preview HTML and CSS',
    description:
      'See how an HTML file or snippet looks, at full, tablet or phone width, without running its scripts or loading remote images, styles or trackers.',
  },
  references: [
    {
      title: 'WHATWG HTML Living Standard — The iframe element: sandbox and srcdoc',
      url: 'https://html.spec.whatwg.org/multipage/iframe-embed-object.html#the-iframe-element',
    },
    {
      title: 'W3C — Content Security Policy Level 3',
      url: 'https://www.w3.org/TR/CSP3/',
    },
  ],
} satisfies ToolDefinition;
