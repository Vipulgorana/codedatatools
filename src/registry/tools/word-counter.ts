import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'word-counter',
  slug: 'word-counter',
  name: 'Word Counter',
  icon: 'text_fields',
  shortDescription:
    'Count words, Unicode graphemes, characters without spaces, UTF-8 bytes, lines, paragraphs, and reading time locally.',
  primaryCategory: 'text-tools',
  secondaryCategories: [],
  aliases: ['character counter', 'count words', 'grapheme counter'],
  template: 'stats',
  io: { input: ['text'], output: ['report'] },
  relatedToolIds: ['case-converter', 'text-diff'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'word-count', worker: 'threshold' },
  seo: {
    title: 'Word Counter Online – Words, Graphemes & UTF-8 Bytes',
    description:
      'Count words, grapheme characters, UTF-8 bytes, lines, paragraphs, sentences, and reading time locally using Intl.Segmenter. Handles CJK and emoji accurately.',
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
