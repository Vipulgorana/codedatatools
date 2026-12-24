import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'unlock-pdf',
  slug: 'unlock-pdf',
  name: 'Unlock PDF',
  icon: 'lock_open',
  shortDescription: 'Remove the password from a PDF that you can open.',
  primaryCategory: 'pdf-tools',
  secondaryCategories: [],
  aliases: [
    'remove password from pdf',
    'pdf password remover',
    'decrypt pdf',
    'pdf unlocker',
    'remove pdf restrictions',
    'unsecure pdf',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['protect-pdf', 'merge-pdf', 'compress-pdf', 'organize-pdf'],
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
  engine: { module: 'pdf-unlock', worker: 'never' },
  seo: {
    title: 'Unlock PDF – Remove a Password You Know',
    description:
      'Save a copy of a PDF without its password, or lift the limits on printing and copying. You need the password if the file asks for one.',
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
