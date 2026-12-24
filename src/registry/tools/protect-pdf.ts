import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'protect-pdf',
  slug: 'protect-pdf',
  name: 'Protect PDF',
  icon: 'lock',
  shortDescription: 'Put a password on a PDF, so that only people who know it can open the file.',
  primaryCategory: 'pdf-tools',
  secondaryCategories: [],
  aliases: [
    'password protect pdf',
    'encrypt pdf',
    'lock pdf',
    'add password to pdf',
    'secure pdf',
    'pdf password',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['unlock-pdf', 'password-generator', 'merge-pdf', 'organize-pdf'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-24',
  privacy: 'local',
  limits: {
    hardBytes: 100_000_000,
    softBytes: 100_000_000,
    workerThresholdBytes: 100_000_000,
    timeoutMs: 30000,
  },
  // The binding is for the settings and examples. Files go to the worker in src/engines/pdf-tasks.
  engine: { module: 'pdf-protect', worker: 'never' },
  seo: {
    title: 'Protect PDF – Add a Password',
    description:
      'Encrypt a PDF with AES-256, so that it opens only with your password. You can also ask readers to block printing and copying.',
  },
  references: [
    {
      title: 'PDF Association — ISO 32000-2 (PDF 2.0)',
      url: 'https://pdfa.org/resource/iso-32000-2/',
    },
    {
      title: 'NIST FIPS 197: Advanced Encryption Standard (AES)',
      url: 'https://csrc.nist.gov/pubs/fips/197/final',
    },
  ],
} satisfies ToolDefinition;
