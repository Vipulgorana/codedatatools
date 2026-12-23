import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'json-unescape',
  slug: 'json-unescape',
  name: 'JSON Unescape',
  icon: 'text_fields',
  shortDescription: 'Turn an escaped JSON string back into readable text.',
  primaryCategory: 'json-tools',
  secondaryCategories: [],
  aliases: ['unescape json string', 'json string unescape'],
  template: 'transform',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['json-escape', 'url-decoder', 'html-entity-decoder'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-23',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 1024 * 1024,
    workerThresholdBytes: 256 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'json-unescape', worker: 'threshold' },
  seo: {
    title: 'JSON Unescape – Decode JSON Strings to Text',
    description:
      'Read a JSON string from a log or an API field as normal text. Line breaks, quotes and \\u codes are decoded once, and a bad escape is pointed out.',
  },
  references: [
    {
      title: 'RFC 8259 §7 — Strings and Unicode escapes',
      url: 'https://datatracker.ietf.org/doc/html/rfc8259#section-7',
    },
    {
      title: 'RFC 8259 §8.2 — Unicode surrogate pairs in JSON',
      url: 'https://datatracker.ietf.org/doc/html/rfc8259#section-8.2',
    },
  ],
} satisfies ToolDefinition;
