import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'sign-pdf',
  slug: 'sign-pdf',
  name: 'Sign PDF',
  icon: 'signature',
  shortDescription: 'Put your signature, a text or the date on a PDF.',
  primaryCategory: 'pdf-tools',
  secondaryCategories: [],
  aliases: [
    'pdf signer',
    'add signature to pdf',
    'electronic signature pdf',
    'e-sign pdf',
    'fill and sign pdf',
    'write on pdf',
    'add text to pdf',
    'draw signature on pdf',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['flatten-pdf', 'protect-pdf', 'merge-pdf', 'edit-pdf-metadata'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 100_000_000,
    softBytes: 100_000_000,
    workerThresholdBytes: 100_000_000,
    timeoutMs: 30000,
  },
  // The binding is for the settings and examples. Files go to the worker in src/engines/pdf-tasks.
  engine: { module: 'pdf-place', worker: 'never' },
  seo: {
    title: 'Sign PDF – Draw or Add Your Signature',
    description:
      'Draw your signature or use a photo of it, put it on the page and add your name and the date. The PDF stays on your device.',
  },
  references: [
    {
      title: 'PDF Association — ISO 32000-2 (PDF 2.0)',
      url: 'https://pdfa.org/resource/iso-32000-2/',
    },
    {
      title: 'eIDAS Regulation (EU) No 910/2014, Article 25',
      url: 'https://eur-lex.europa.eu/eli/reg/2014/910/oj/eng',
    },
  ],
} satisfies ToolDefinition;
