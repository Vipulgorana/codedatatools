import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'data-size-converter',
  slug: 'data-size-converter',
  name: 'Data Size Converter',
  icon: 'swap_horiz',
  shortDescription: 'Convert between MB, GB, TB and GiB, and see how long a download takes.',
  primaryCategory: 'developer-tools',
  secondaryCategories: [],
  aliases: [
    'mb to gb',
    'gb to mb',
    'bytes to mb',
    'gb to tb',
    'mib to mb',
    'file size converter',
    'download time calculator',
  ],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: [
    'number-base-converter',
    'px-to-rem',
    'unix-timestamp-converter',
    'subnet-calculator',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 64 * 1024,
    softBytes: 64 * 1024,
    workerThresholdBytes: 64 * 1024,
    timeoutMs: 5000,
  },
  engine: { module: 'data-size', worker: 'never' },
  seo: {
    title: 'Data Size Converter – MB, GB, TB, GiB',
    description:
      'Convert bytes, kB, MB, GB, TB and PB to KiB, MiB, GiB and TiB with every digit, and see how long the file takes to download.',
  },
  references: [
    {
      title: 'NIST: Prefixes for binary multiples',
      url: 'https://physics.nist.gov/cuu/Units/binary.html',
    },
  ],
} satisfies ToolDefinition;
