import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'password-generator',
  slug: 'password-generator',
  name: 'Password Generator',
  icon: 'password',
  shortDescription: 'Make random passwords with the length and characters you need.',
  primaryCategory: 'generator-tools',
  secondaryCategories: [],
  aliases: ['random password', 'strong password generator'],
  template: 'generate',
  io: { input: [], output: ['text'] },
  relatedToolIds: ['random-string-generator', 'uuid-generator', 'hash-generator'],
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
  engine: { module: 'password-generate', worker: 'never' },
  seo: {
    title: 'Password Generator Online – Random Passwords',
    description:
      'Make random passwords of 8 to 128 characters with the character types you choose. They are generated in your browser and are not saved.',
  },
  references: [
    {
      title: 'MDN — Crypto.getRandomValues()',
      url: 'https://developer.mozilla.org/en-US/docs/Web/API/Crypto/getRandomValues',
    },
    {
      title: 'NIST SP 800-63B-4 — Digital Identity Guidelines (Passwords)',
      url: 'https://pages.nist.gov/800-63-4/sp800-63b.html',
    },
  ],
} satisfies ToolDefinition;
