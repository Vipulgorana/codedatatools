import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'bcrypt-generator',
  slug: 'bcrypt-generator',
  name: 'Bcrypt Generator',
  icon: 'lock',
  shortDescription: 'Hash a password with bcrypt, or check whether a password fits a hash.',
  primaryCategory: 'generator-tools',
  secondaryCategories: ['developer-tools'],
  aliases: [
    'bcrypt hash generator',
    'bcrypt checker',
    'bcrypt verify',
    'bcrypt online',
    'htpasswd bcrypt',
    'bcrypt password hash',
  ],
  template: 'generate',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: [
    'hash-generator',
    'password-generator',
    'random-string-generator',
    'jwt-encoder',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: { hardBytes: 4096, softBytes: 4096, workerThresholdBytes: 1, timeoutMs: 120000 },
  engine: { module: 'bcrypt', worker: 'always' },
  seo: {
    title: 'Bcrypt Generator and Checker',
    description:
      'Make a bcrypt hash with a cost from 4 to 15, or check a password against an existing $2a$, $2b$ or $2y$ hash. The password stays in your browser.',
  },
  references: [
    {
      title: 'A Future-Adaptable Password Scheme, Provos and Mazières, 1999',
      url: 'https://www.usenix.org/legacy/events/usenix99/provos/provos.pdf',
    },
    {
      title: 'OWASP Password Storage Cheat Sheet',
      url: 'https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html',
    },
  ],
} satisfies ToolDefinition;
