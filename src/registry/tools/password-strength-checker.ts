import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'password-strength-checker',
  slug: 'password-strength-checker',
  name: 'Password Strength Checker',
  icon: 'password',
  shortDescription: 'Estimate how hard a password is to guess, without sending it anywhere.',
  primaryCategory: 'developer-tools',
  secondaryCategories: [],
  aliases: ['password checker', 'how strong is my password', 'password entropy', 'password tester'],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['password-generator', 'bcrypt-generator', 'hash-generator'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 65536,
    softBytes: 65536,
    workerThresholdBytes: 65536,
    timeoutMs: 5000,
  },
  engine: { module: 'password-strength', worker: 'never' },
  seo: {
    title: 'Password Strength Checker – In Your Browser',
    description:
      'Get an estimate of a password’s entropy and guessing time, with the patterns that weaken it. The password stays on your device.',
  },
  references: [
    {
      title: 'NIST SP 800-63B: Digital Identity Guidelines',
      url: 'https://pages.nist.gov/800-63-4/sp800-63b.html',
    },
  ],
} satisfies ToolDefinition;
