import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'password-generator',
  slug: 'password-generator',
  name: 'Password Generator',
  icon: 'password',
  shortDescription:
    'Generate unbiased passwords locally using Web Crypto rejection sampling with live entropy.',
  primaryCategory: 'generator-tools',
  secondaryCategories: [],
  aliases: ['random password', 'strong password generator'],
  template: 'generate',
  io: { input: [], output: ['text'] },
  relatedToolIds: ['random-string-generator', 'uuid-generator'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  limits: {
    hardBytes: 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 512 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'password-generate', worker: 'never' },
  seo: {
    title: 'Password Generator Online – Web Crypto Random Passwords',
    description:
      'Generate unbiased random passwords locally using the Web Crypto API with rejection sampling, customizable character classes, and live entropy estimates.',
  },
  references: [
    {
      title: 'MDN — Crypto.getRandomValues()',
      url: 'https://developer.mozilla.org/en-US/docs/Web/API/Crypto/getRandomValues',
    },
    {
      title: 'NIST SP 800-63B — Digital Identity Guidelines (Memorized Secrets)',
      url: 'https://pages.nist.gov/800-63-3/sp800-63b.html',
    },
  ],
} satisfies ToolDefinition;
