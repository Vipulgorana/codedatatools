import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'uuid-generator',
  slug: 'uuid-generator',
  name: 'UUID Generator',
  icon: 'fingerprint',
  shortDescription: 'Generate RFC 9562 UUID v4 and monotonic UUID v7 identifiers locally in bulk.',
  primaryCategory: 'generator-tools',
  secondaryCategories: [],
  aliases: ['guid generator', 'uuid v4', 'uuid v7'],
  template: 'generate',
  io: { input: [], output: ['text'] },
  relatedToolIds: ['random-string-generator', 'password-generator', 'hash-generator'],
  featured: true,
  status: 'published',
  lastMeaningfulModified: '2026-12-22',
  privacy: 'local',
  limits: {
    hardBytes: 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 512 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'uuid-generate', worker: 'never' },
  seo: {
    title: 'UUID Generator Online – Generate UUID v4 & v7',
    description:
      'Generate bulk RFC 9562 UUID v4 and timestamp-ordered UUID v7 identifiers locally using the Web Crypto API. Customize count, casing, and hyphenation.',
  },
  references: [
    {
      title: 'IETF RFC 9562 — Universally Unique IDentifiers (UUIDs)',
      url: 'https://datatracker.ietf.org/doc/html/rfc9562',
    },
    {
      title: 'MDN — Crypto.randomUUID()',
      url: 'https://developer.mozilla.org/en-US/docs/Web/API/Crypto/randomUUID',
    },
  ],
} satisfies ToolDefinition;
