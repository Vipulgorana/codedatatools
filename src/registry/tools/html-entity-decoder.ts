import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'html-entity-decoder',
  slug: 'html-entity-decoder',
  name: 'HTML Entity Decoder',
  icon: 'html',
  shortDescription:
    'Decode WHATWG HTML5 named and numeric entities to plain text locally without DOM execution.',
  primaryCategory: 'html-tools',
  secondaryCategories: [],
  aliases: ['html unescape', 'unescape html entities', 'decode html characters'],
  template: 'transform',
  io: { input: ['html'], output: ['text'] },
  relatedToolIds: ['html-entity-encoder', 'html-formatter', 'url-decoder'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'html-entity-decode', worker: 'threshold' },
  seo: {
    title: 'HTML Entity Decoder Online – Unescape HTML Entities',
    description:
      'Decode all 2,125 WHATWG HTML5 named entities and numeric references into inert plain text locally. Handles legacy semicolon-less entities safely without innerHTML.',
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
