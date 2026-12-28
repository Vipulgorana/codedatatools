import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'uuid-generator',
  slug: 'uuid-generator',
  name: 'UUID Generator',
  icon: 'fingerprint',
  shortDescription: 'Create random v4 or time-ordered v7 UUIDs, one or up to 1,000 at a time.',
  primaryCategory: 'generator-tools',
  secondaryCategories: [],
  aliases: ['guid generator', 'uuid v4', 'uuid v7'],
  template: 'generate',
  io: { input: [], output: ['text'] },
  relatedToolIds: [
    'random-string-generator',
    'password-generator',
    'hash-generator',
    'uuid-decoder',
  ],
  featured: true,
  status: 'published',
  lastMeaningfulModified: '2026-12-24',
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
      'Generate up to 1,000 random v4 or time-ordered v7 UUIDs at once. Copy one or all of them, with or without hyphens, in upper or lower case.',
  },
  references: [
    {
      title: 'IETF RFC 9562, Universally Unique IDentifiers (UUIDs)',
      url: 'https://datatracker.ietf.org/doc/html/rfc9562',
    },
    {
      title: 'MDN, Crypto.randomUUID()',
      url: 'https://developer.mozilla.org/en-US/docs/Web/API/Crypto/randomUUID',
    },
  ],
} satisfies ToolDefinition;
