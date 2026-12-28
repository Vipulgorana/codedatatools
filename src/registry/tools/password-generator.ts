import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'password-generator',
  slug: 'password-generator',
  name: 'Password Generator',
  icon: 'password',
  shortDescription:
    'Make random passwords, or passphrases of easy words, with the length you need.',
  primaryCategory: 'generator-tools',
  secondaryCategories: [],
  aliases: ['random password', 'strong password generator', 'passphrase generator'],
  template: 'generate',
  io: { input: [], output: ['text'] },
  relatedToolIds: [
    'random-string-generator',
    'uuid-generator',
    'hash-generator',
    'password-strength-checker',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-24',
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
      'Make random passwords of 8 to 128 characters or passphrases of 3 to 12 words. They are generated in your browser and are not saved.',
  },
  references: [
    {
      title: 'EFF, Word lists for random passphrases (CC BY 3.0 US)',
      url: 'https://www.eff.org/dice',
    },
    {
      title: 'MDN, Crypto.getRandomValues()',
      url: 'https://developer.mozilla.org/en-US/docs/Web/API/Crypto/getRandomValues',
    },
    {
      title: 'NIST SP 800-63B-4, Digital Identity Guidelines (Passwords)',
      url: 'https://pages.nist.gov/800-63-4/sp800-63b.html',
    },
  ],
} satisfies ToolDefinition;
