import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'random-number-generator',
  slug: 'random-number-generator',
  name: 'Random Number Generator',
  icon: 'casino',
  shortDescription: 'Pick one or many random whole numbers from a range, with or without repeats.',
  primaryCategory: 'generator-tools',
  secondaryCategories: [],
  aliases: ['random number', 'number picker', 'rng', 'lottery number generator', 'random integer'],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['random-string-generator', 'password-generator', 'uuid-generator'],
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
  engine: { module: 'random-number', worker: 'never' },
  seo: {
    title: 'Random Number Generator – Pick from a Range',
    description:
      'Choose a range and get one random number or up to 1,000, with or without repeats, drawn from your browser’s secure random source.',
  },
  references: [{ title: 'W3C: Web Cryptography API', url: 'https://www.w3.org/TR/WebCryptoAPI/' }],
} satisfies ToolDefinition;
