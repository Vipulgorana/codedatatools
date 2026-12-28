import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'remove-duplicate-lines',
  slug: 'remove-duplicate-lines',
  name: 'Remove Duplicate Lines',
  icon: 'filter_list',
  shortDescription: 'Remove repeated lines from a list, and sort or trim it if you like.',
  primaryCategory: 'text-tools',
  secondaryCategories: [],
  aliases: [
    'remove duplicates from list',
    'dedupe lines',
    'unique lines',
    'sort lines alphabetically',
    'find duplicate lines',
    'remove empty lines',
  ],
  template: 'transform',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['text-diff', 'word-counter', 'case-converter', 'csv-to-json', 'text-repeater'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-23',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 64 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'lines-dedupe', worker: 'threshold' },
  seo: {
    title: 'Remove Duplicate Lines – Clean and Sort a List',
    description:
      'Paste a list and remove duplicate lines. Keep the first or last copy, show only repeated lines, ignore case, trim spaces, drop empty lines, or sort.',
  },
  references: [
    {
      title: 'MDN, Intl.Collator (how lines are sorted)',
      url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Collator',
    },
  ],
} satisfies ToolDefinition;
