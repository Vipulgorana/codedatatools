import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'url-decoder',
  slug: 'url-decoder',
  name: 'URL Decoder',
  icon: 'swap_horiz',
  shortDescription:
    'Decode percent-encoded URLs to readable text and find broken or doubled escapes.',
  primaryCategory: 'encoding-tools',
  secondaryCategories: [],
  aliases: ['percent decode', 'decode url', 'uri decoder', 'decodeuricomponent'],
  template: 'transform',
  io: { input: ['url-encoded'], output: ['text'] },
  relatedToolIds: ['url-encoder', 'base64-decoder', 'json-unescape', 'http-status-codes'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-24',
  privacy: 'local',
  limits: {
    hardBytes: 20 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'url-decode', worker: 'threshold' },
  seo: {
    title: 'URL Decoder – Decode URLs & Query Strings',
    description:
      'Read percent-encoded links and query strings as text. Broken escapes and bad UTF-8 are pointed out, and double encoding is flagged.',
  },
  references: [
    {
      title: 'RFC 3986, Uniform Resource Identifier (URI): Generic Syntax',
      url: 'https://www.rfc-editor.org/rfc/rfc3986',
    },
    {
      title: 'WHATWG URL Standard, application/x-www-form-urlencoded',
      url: 'https://url.spec.whatwg.org/#application/x-www-form-urlencoded',
    },
  ],
} satisfies ToolDefinition;
