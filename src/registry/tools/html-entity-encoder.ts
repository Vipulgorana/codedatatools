import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'html-entity-encoder',
  slug: 'html-entity-encoder',
  name: 'HTML Entity Encoder',
  icon: 'html',
  shortDescription:
    'Escape HTML characters into minimal, numeric, or WHATWG named HTML5 entities locally.',
  primaryCategory: 'html-tools',
  secondaryCategories: [],
  aliases: ['html escape', 'escape html entities', 'html character reference encoder'],
  template: 'transform',
  io: { input: ['text'], output: ['html'] },
  relatedToolIds: ['html-entity-decoder', 'html-formatter', 'url-encoder'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'html-entity-encode', worker: 'threshold' },
  seo: {
    title: 'HTML Entity Encoder Online – Escape HTML Characters',
    description:
      'Encode reserved HTML characters and non-ASCII Unicode into minimal, numeric, or named HTML5 entities locally without double-decoding input.',
  },
  references: [
    {
      title: 'WHATWG HTML Living Standard — Named character references',
      url: 'https://html.spec.whatwg.org/multipage/named-characters.html',
    },
    {
      title: 'OWASP Cross-Site Scripting Prevention Cheat Sheet (Context Escaping)',
      url: 'https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html',
    },
  ],
} satisfies ToolDefinition;
