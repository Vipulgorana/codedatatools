import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'random-string-generator',
  slug: 'random-string-generator',
  name: 'Random String Generator',
  icon: 'shuffle',
  shortDescription:
    'Generate unbiased random strings from preset or custom character sets locally via Web Crypto.',
  primaryCategory: 'generator-tools',
  secondaryCategories: [],
  aliases: ['random text generator', 'random token generator'],
  template: 'generate',
  io: { input: [], output: ['text'] },
  relatedToolIds: ['password-generator', 'uuid-generator'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  limits: {
    hardBytes: 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 512 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'random-string-generate', worker: 'never' },
  seo: {
    title: 'Random String Generator – Custom Charset & Entropy',
    description:
      'Generate uniform random strings locally from preset or custom character sets using Web Crypto rejection sampling with instant entropy calculation.',
  },
  references: [
    {
      title: 'MDN — Crypto.getRandomValues()',
      url: 'https://developer.mozilla.org/en-US/docs/Web/API/Crypto/getRandomValues',
    },
    {
      title: 'IETF RFC 4648 — Base64url Alphabet Reference',
      url: 'https://datatracker.ietf.org/doc/html/rfc4648#section-5',
    },
  ],
} satisfies ToolDefinition;
