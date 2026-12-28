import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'random-string-generator',
  slug: 'random-string-generator',
  name: 'Random String Generator',
  icon: 'shuffle',
  shortDescription: 'Generate random IDs and test tokens from a set of characters you choose.',
  primaryCategory: 'generator-tools',
  secondaryCategories: [],
  aliases: ['random text generator', 'random token generator'],
  template: 'generate',
  io: { input: [], output: ['text'] },
  relatedToolIds: [
    'password-generator',
    'uuid-generator',
    'hash-generator',
    'random-number-generator',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-23',
  privacy: 'local',
  limits: {
    hardBytes: 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 512 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'random-string-generate', worker: 'never' },
  seo: {
    title: 'Random String Generator – Random Tokens',
    description:
      'Generate random strings for test data, IDs and tokens from hex, URL-safe or your own characters, and see how many bits of entropy each one has.',
  },
  references: [
    {
      title: 'MDN, Crypto.getRandomValues()',
      url: 'https://developer.mozilla.org/en-US/docs/Web/API/Crypto/getRandomValues',
    },
    {
      title: 'IETF RFC 4648, Base64url Alphabet Reference',
      url: 'https://datatracker.ietf.org/doc/html/rfc4648#section-5',
    },
  ],
} satisfies ToolDefinition;
