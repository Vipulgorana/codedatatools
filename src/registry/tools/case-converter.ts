import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'case-converter',
  slug: 'case-converter',
  name: 'Case Converter',
  icon: 'text_fields',
  shortDescription:
    'Convert identifiers and prose between camelCase, PascalCase, snake_case, kebab-case, CONSTANT_CASE, Title, and Sentence case locally.',
  primaryCategory: 'text-tools',
  secondaryCategories: [],
  aliases: ['camelcase converter', 'snake case converter', 'uppercase converter'],
  template: 'transform',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['word-counter', 'text-diff'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'case-convert', worker: 'threshold' },
  seo: {
    title: 'Case Converter Online – camelCase, snake_case & Title',
    description:
      'Convert text between UPPER, lower, Title, Sentence, camelCase, PascalCase, snake_case, kebab-case, and CONSTANT_CASE locally using Unicode word boundaries.',
  },
  references: [
    {
      title: 'MDN — Intl.Segmenter',
      url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter',
    },
    {
      title: 'Unicode UAX #29 — Unicode Text Segmentation',
      url: 'https://unicode.org/reports/tr29/',
    },
  ],
} satisfies ToolDefinition;
