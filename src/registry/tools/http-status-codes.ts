import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'http-status-codes',
  slug: 'http-status-codes',
  name: 'HTTP Status Codes',
  icon: 'lan',
  shortDescription: 'Look up what a status code means and what you can do about it.',
  primaryCategory: 'developer-tools',
  secondaryCategories: [],
  aliases: [
    'status codes',
    'http codes',
    '404',
    '500 error',
    '502 bad gateway',
    'http error codes',
  ],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['curl-converter', 'jwt-decoder', 'ascii-table', 'url-decoder'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 64 * 1024,
    softBytes: 64 * 1024,
    workerThresholdBytes: 64 * 1024,
    timeoutMs: 5000,
  },
  engine: { module: 'http-status', worker: 'never' },
  seo: {
    title: 'HTTP Status Codes – Meaning and What to Do',
    description:
      'Search all registered HTTP status codes by number or word, with the meaning and a hint for fixing it. Includes nginx and Cloudflare codes.',
  },
  references: [
    {
      title: 'IANA: HTTP Status Code Registry',
      url: 'https://www.iana.org/assignments/http-status-codes/http-status-codes.xhtml',
    },
    { title: 'RFC 9110: HTTP Semantics', url: 'https://www.rfc-editor.org/rfc/rfc9110' },
  ],
} satisfies ToolDefinition;
