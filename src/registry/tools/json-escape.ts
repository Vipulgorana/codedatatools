import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'json-escape',
  slug: 'json-escape',
  name: 'JSON Escape',
  icon: 'text_fields',
  shortDescription: 'Turn text with quotes and line breaks into a valid JSON string.',
  primaryCategory: 'json-tools',
  secondaryCategories: [],
  aliases: ['escape json string', 'json string escape', 'escape text for json'],
  template: 'transform',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['json-unescape', 'url-encoder', 'html-entity-encoder'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-23',
  privacy: 'local',
  limits: {
    hardBytes: 5 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'json-escape', worker: 'threshold' },
  seo: {
    title: 'JSON Escape – Escape Text for JSON Strings',
    description:
      'Turn multi-line text, quotes, backslashes and tabs into a valid JSON string. Add the outer quotes, or escape non-ASCII characters when you need to.',
  },
  references: [
    {
      title: 'RFC 8259 §7, Strings in JSON',
      url: 'https://datatracker.ietf.org/doc/html/rfc8259#section-7',
    },
    {
      title: 'ECMA-404, String syntax specification',
      url: 'https://ecma-international.org/publications-and-standards/standards/ecma-404/',
    },
  ],
} satisfies ToolDefinition;
