import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'case-converter',
  slug: 'case-converter',
  name: 'Case Converter',
  icon: 'text_fields',
  shortDescription: 'Convert text between camelCase, snake_case, Title Case and other styles.',
  primaryCategory: 'text-tools',
  secondaryCategories: [],
  aliases: [
    'camelcase converter',
    'snake case converter',
    'uppercase converter',
    'capitalize text',
  ],
  template: 'transform',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['word-counter', 'text-diff', 'remove-duplicate-lines', 'fancy-text-generator'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-24',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 16 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'case-convert', worker: 'threshold' },
  seo: {
    title: 'Case Converter – Upper, Lower & camelCase',
    description:
      'Change text or a list of names to camelCase, snake_case, kebab-case, CONSTANT_CASE, Title Case and more, one line at a time.',
  },
  references: [
    {
      title: 'MDN, Intl.Segmenter',
      url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter',
    },
    {
      title: 'Unicode UAX #29, Unicode Text Segmentation',
      url: 'https://unicode.org/reports/tr29/',
    },
  ],
} satisfies ToolDefinition;
