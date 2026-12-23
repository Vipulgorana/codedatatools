import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'text-diff',
  slug: 'text-diff',
  name: 'Text Diff',
  icon: 'difference',
  shortDescription: 'Compare two texts and see what was added or removed.',
  primaryCategory: 'text-tools',
  secondaryCategories: [],
  aliases: ['compare text', 'diff checker', 'online text diff'],
  template: 'compare',
  io: { input: ['text'], output: ['report'] },
  relatedToolIds: ['json-diff', 'case-converter', 'word-counter', 'remove-duplicate-lines'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-23',
  privacy: 'local',
  limits: {
    hardBytes: 2 * 1024 * 1024,
    softBytes: 256 * 1024,
    workerThresholdBytes: 32 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'text-diff', worker: 'threshold' },
  seo: {
    title: 'Text Diff – Online Diff Checker & Compare',
    description:
      'Compare two texts by line, word or character and see what was added or removed. Ignore spacing or letter case, and save the result as a diff.',
  },
  references: [
    {
      title: 'Eugene W. Myers — An O(ND) Difference Algorithm and Its Variations (1986)',
      url: 'https://doi.org/10.1007/BF01840446',
    },
    {
      title: 'MDN — Web Workers API',
      url: 'https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API',
    },
  ],
} satisfies ToolDefinition;
