import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'word-counter',
  slug: 'word-counter',
  name: 'Word Counter',
  icon: 'text_fields',
  shortDescription: 'Count words, characters, bytes and reading time in your text.',
  primaryCategory: 'text-tools',
  secondaryCategories: [],
  aliases: ['character counter', 'count words', 'grapheme counter'],
  template: 'stats',
  io: { input: ['text'], output: ['report'] },
  relatedToolIds: [
    'case-converter',
    'text-diff',
    'remove-duplicate-lines',
    'lorem-ipsum-generator',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-23',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'word-count', worker: 'threshold' },
  seo: {
    title: 'Word Counter – Word & Character Count Online',
    description:
      'Count words, characters, bytes, lines, sentences and reading time. Emoji count as one character, and Japanese or Chinese text is split into words.',
  },
  references: [
    {
      title: 'MDN — Intl.Segmenter',
      url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter',
    },
    {
      title: 'Unicode UAX #29 — Grapheme Cluster & Word Boundaries',
      url: 'https://unicode.org/reports/tr29/',
    },
  ],
} satisfies ToolDefinition;
