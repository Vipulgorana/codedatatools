import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'html-entity-decoder',
  slug: 'html-entity-decoder',
  name: 'HTML Entity Decoder',
  icon: 'html',
  shortDescription: 'Turn HTML entities in exports and feeds back into normal text.',
  primaryCategory: 'html-tools',
  secondaryCategories: [],
  aliases: ['html unescape', 'unescape html entities', 'decode html characters'],
  template: 'transform',
  io: { input: ['html'], output: ['text'] },
  relatedToolIds: ['html-entity-encoder', 'html-formatter', 'url-decoder'],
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
  engine: { module: 'html-entity-decode', worker: 'threshold' },
  seo: {
    title: 'HTML Entity Decoder – Unescape HTML Online',
    description:
      'Turn &amp;, &lt;, &#8364; and other HTML entities back into characters. Follows the browser rules for legacy forms without a semicolon.',
  },
  references: [
    {
      title: 'WHATWG HTML Living Standard — Character reference state',
      url: 'https://html.spec.whatwg.org/multipage/parsing.html#character-reference-state',
    },
    {
      title: 'WHATWG HTML Living Standard — Named character references',
      url: 'https://html.spec.whatwg.org/multipage/named-characters.html',
    },
  ],
} satisfies ToolDefinition;
