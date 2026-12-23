import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'url-encoder',
  slug: 'url-encoder',
  name: 'URL Encoder',
  icon: 'swap_horiz',
  shortDescription: 'Percent-encode text so it is safe in a URL, as one value or a whole address.',
  primaryCategory: 'encoding-tools',
  secondaryCategories: [],
  aliases: ['percent encode', 'encode url', 'uri encoder', 'encodeuricomponent'],
  template: 'transform',
  io: { input: ['text'], output: ['url-encoded'] },
  relatedToolIds: ['url-decoder', 'base64-encoder', 'json-escape'],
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
  engine: { module: 'url-encode', worker: 'threshold' },
  seo: {
    title: 'URL Encoder – Encode URLs & Query Strings',
    description:
      'Percent-encode a query value so that &, = and spaces do not break the address, or encode a whole URL and keep its separators working.',
  },
  references: [
    {
      title: 'RFC 3986 — Uniform Resource Identifier (URI): Generic Syntax',
      url: 'https://www.rfc-editor.org/rfc/rfc3986',
    },
    {
      title: 'MDN — encodeURIComponent() and encodeURI()',
      url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent',
    },
  ],
} satisfies ToolDefinition;
