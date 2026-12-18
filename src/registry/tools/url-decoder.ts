import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'url-decoder',
  slug: 'url-decoder',
  name: 'URL Decoder',
  icon: 'swap_horiz',
  shortDescription:
    'Decode percent-encoded URLs and UTF-8 query strings locally with exact error positions.',
  primaryCategory: 'encoding-tools',
  secondaryCategories: [],
  aliases: ['percent decode', 'decode url', 'uri decoder', 'decodeuricomponent'],
  template: 'transform',
  io: { input: ['url-encoded'], output: ['text'] },
  relatedToolIds: ['url-encoder', 'base64-decoder', 'json-unescape'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  limits: {
    hardBytes: 20 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'url-decode', worker: 'threshold' },
  seo: {
    title: 'URL Decoder Online – Decode Percent-Encoded URLs',
    description:
      'Decode RFC 3986 percent-encoded URLs and UTF-8 query parameters locally. Diagnoses malformed % sequences by position without throwing errors and detects double-encoding.',
  },
  references: [
    {
      title: 'RFC 3986 — Uniform Resource Identifier (URI): Generic Syntax',
      url: 'https://www.rfc-editor.org/rfc/rfc3986',
    },
    {
      title: 'WHATWG URL Standard — application/x-www-form-urlencoded',
      url: 'https://url.spec.whatwg.org/#application/x-www-form-urlencoded',
    },
  ],
} satisfies ToolDefinition;
